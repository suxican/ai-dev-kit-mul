# T001 Windows 实测：在 PowerShell 里通过全局链接的 ai-kit（npm link）跑全部命令
# 用法：powershell -ExecutionPolicy Bypass -File test\windows-smoke.ps1
# 需要全局 ai-kit（在 ai-dev-kit 仓库里运行 npm link）。任一检查失败时退出码为 1。
# 路径故意含空格和中文。每次运行都在系统临时目录里新建一个唯一目录（创建失败立即退出，不会碰已有目录），
# 结束后只删除本次成功创建的这个目录。测试项目必须是独立的 git 仓库，否则在任何 git 写入之前终止。
# 注意：Windows PowerShell 5.1 会把没有 BOM 的 UTF-8 脚本按 GBK 读取，所以本文件必须保存为带 BOM 的 UTF-8。
$ErrorActionPreference = 'Continue'
$tempDir = [IO.Path]::GetFullPath($env:TEMP).TrimEnd([char]92)
$root = Join-Path $tempDir ('ai kit 测试 ' + [guid]::NewGuid().ToString('N').Substring(0, 8))
$created = $false
try {
  New-Item -ItemType Directory -Path $root -ErrorAction Stop | Out-Null  # 已存在或失败都是终止性错误
  $created = $true
} catch {
  Write-Output "无法创建测试目录 $root：$($_.Exception.Message)"
  exit 1
}
function SameDir($a, $b) {
  return [string]::Equals([IO.Path]::GetFullPath($a).TrimEnd([char]92), [IO.Path]::GetFullPath($b).TrimEnd([char]92), [StringComparison]::OrdinalIgnoreCase)
}
$results = New-Object System.Collections.ArrayList
function Check($name, $ok, $detail) {
  [void]$results.Add([pscustomobject]@{ 项 = $name; 结果 = $(if ($ok) { 'PASS' } else { 'FAIL' }); 说明 = $detail })
}
function Run($argsList) {
  $o = & ai-kit @argsList 2>&1 | Out-String
  return [pscustomobject]@{ Code = $LASTEXITCODE; Out = ($o -replace ([string][char]27 + '\[[0-9;]*m'), '') }
}
# 前置操作（git 提交、合并等）也要检查退出码，失败记入结果
function GitStep($what, $gitArgs) {
  $o = & git @gitArgs 2>&1 | Out-String
  if ($LASTEXITCODE -ne 0) { Check "前置：$what" $false ($o.Trim()) }
  return $o
}
function Cleanup {
  # 只删除本次成功创建的目录：确认已登记、父目录正是系统临时目录、目录名带本脚本的前缀
  if ($created -and (SameDir (Split-Path -Parent $root) $tempDir) -and (Split-Path -Leaf $root).StartsWith('ai kit 测试 ')) {
    Remove-Item -LiteralPath $root -Recurse -Force -ErrorAction SilentlyContinue
  }
}

try {
  # 1 基础
  $r = Run @('--version'); Check '--version' ($r.Code -eq 0 -and $r.Out.Trim() -match '^\d+\.\d+\.\d+$') $r.Out.Trim()
  $r = Run @('--help'); Check '--help' ($r.Code -eq 0 -and $r.Out.Contains('task new')) "退出码 $($r.Code)"
  $r = Run @('nosuchcmd'); Check '未知命令返回非零' ($r.Code -ne 0) "退出码 $($r.Code)"

  # 2 init：目录不存在，含空格和中文
  $proj = Join-Path $root '项目 一'
  $r = Run @('init', $proj)
  Check 'init 新目录' ($r.Code -eq 0 -and (Test-Path "$proj\AGENTS.md") -and (Test-Path "$proj\.git")) "退出码 $($r.Code)"
  # 后面要执行 git config / add / commit：必须先确认测试项目自己是一个独立的 git 仓库（TEMP 在别的仓库里时 init 会沿用外层仓库）
  $top = (& git -C $proj rev-parse --show-toplevel 2>$null | Out-String).Trim()
  if ($r.Code -ne 0 -or -not $top -or -not (SameDir $top $proj)) {
    throw "测试项目不是独立的 git 仓库（init 退出码 $($r.Code)，git 根目录：$top），为避免改动外层仓库，已在任何 git 写入之前终止"
  }
  Check 'init 重复被拒绝' ((Run @('init', $proj)).Code -ne 0) ''
  $agents = Get-Content -Raw -Encoding UTF8 "$proj\AGENTS.md"
  Check 'AGENTS.md 中文未乱码' ($agents.Contains('多 AI 协作协议')) ''
  Check '.ai-kit.json 版本' ((Get-Content -Raw "$proj\.ai-kit.json") -match '"kitVersion"') ''

  # 3 doctor
  $r = Run @('doctor', $proj); Check 'doctor 完整项目' ($r.Code -eq 0) "退出码 $($r.Code)"
  $empty = Join-Path $root '空目录'; New-Item -ItemType Directory $empty | Out-Null
  $r = Run @('doctor', $empty); Check 'doctor 空目录报错' ($r.Code -ne 0) "退出码 $($r.Code)"

  # 4 提交一次，测 task 命令
  Push-Location -LiteralPath $proj -ErrorAction Stop
  GitStep 'git config user.name' @('config', 'user.name', 't') | Out-Null
  GitStep 'git config user.email' @('config', 'user.email', 't@t') | Out-Null
  GitStep 'git add' @('add', '-A') | Out-Null
  GitStep 'git commit' @('commit', '-qm', 'init') | Out-Null
  $base = (git branch --show-current)

  $r = Run @('task', 'new'); $m = [regex]::Match($r.Out, '任务 ID：([A-Za-z0-9._-]+)')
  Check 'task new 自动编号(worktree)' ($r.Code -eq 0 -and $m.Success) "ID=$($m.Groups[1].Value)"
  $id1 = $m.Groups[1].Value
  $wt1 = Join-Path $root "项目 一-$id1"
  Check 'worktree 目录已创建(含空格中文路径)' (Test-Path "$wt1\AGENTS.md") $wt1
  Check 'worktree 分支正确' ((git -C $wt1 branch --show-current) -eq "task/$id1") ''
  Check '原目录仍在原分支' ((git branch --show-current) -eq $base) ''

  $r = Run @('task', 'list'); Check 'task list 含 worktree' ($r.Code -eq 0 -and $r.Out.Contains($id1)) ''

  $r = Run @('task', 'new', '--no-worktree'); $m = [regex]::Match($r.Out, '任务 ID：([A-Za-z0-9._-]+)')
  Check 'task new --no-worktree 自动编号' ($r.Code -eq 0 -and $m.Success -and $m.Groups[1].Value -ne $id1) "ID=$($m.Groups[1].Value)"
  $id2 = $m.Groups[1].Value
  Check '--no-worktree 已切分支' ((git branch --show-current) -eq "task/$id2") ''
  GitStep 'git switch 回基准分支' @('switch', '-q', $base) | Out-Null

  # 5 在 worktree 里改文件并提交，再 remove，合并，删分支
  Set-Content -Encoding UTF8 -Path "$wt1\a.txt" -Value '内容'
  GitStep 'worktree 里 git add' @('-C', $wt1, 'add', '-A') | Out-Null
  GitStep 'worktree 里 git commit' @('-C', $wt1, 'commit', '-qm', "feat($id1): x") | Out-Null
  $r = Run @('task', 'remove', $id1); Check 'task remove' ($r.Code -eq 0 -and -not (Test-Path $wt1)) "退出码 $($r.Code)"
  GitStep '合并任务分支' @('merge', '-q', '--no-ff', "task/$id1", '-m', 'merge') | Out-Null
  GitStep '删除已合并分支' @('branch', '-d', "task/$id1") | Out-Null
  Check '合并后可删除分支' (-not (git branch --list "task/$id1")) ''
  Check '合并后文件进入基准分支' (Test-Path "$proj\a.txt") ''

  # 6 显式 ID + --base + --dir：自定义目录的 worktree 必须用同一个 --dir 移除
  $custom = Join-Path $root 'custom 目录'
  $r = Run @('task', 'new', 'X9', '--base', $base, '--dir', $custom)
  Check 'task new 显式 ID/--dir' ($r.Code -eq 0 -and (Test-Path "$custom\AGENTS.md")) "退出码 $($r.Code)"
  $r = Run @('task', 'remove', 'X9', '--dir', $custom)
  Check 'task remove 自定义目录(同一 --dir)' ($r.Code -eq 0 -and -not (Test-Path $custom)) "退出码 $($r.Code)"

  # 7 update
  $r = Run @('update', $proj); Check 'update' ($r.Code -eq 0) "退出码 $($r.Code)"
  $dirty = @(git status --porcelain --untracked-files=no | Where-Object { $_ -notmatch '\.ai-kit\.json' })
  Check 'update 后无多余改动' ($dirty.Count -eq 0) ($dirty -join ';')

  # 8 doctor 对流程的警告（一个未合并的 task 分支）
  GitStep '建未合并任务分支' @('switch', '-q', '-c', 'task/Z1') | Out-Null
  Set-Content -Path z.txt -Value z
  GitStep 'git add z' @('add', '-A') | Out-Null
  GitStep 'git commit z' @('commit', '-qm', 'feat(Z1): z') | Out-Null
  GitStep '切回基准分支' @('switch', '-q', $base) | Out-Null
  $r = Run @('doctor', $proj); Check 'doctor 警告未合并任务分支' ($r.Out.Contains('task/Z1') -and $r.Out.Contains('尚未合并')) ''
  Pop-Location

  # 9 CRLF：用 CRLF 的 AGENTS.md 升级，项目内容保留
  $p2 = Join-Path $root 'crlf项目'; $null = Run @('init', $p2)
  $a = Get-Content -Raw -Encoding UTF8 "$p2\AGENTS.md"
  $a = ($a -replace "`r`n", "`n") + "`n## 项目私有`n我的内容`n"
  [IO.File]::WriteAllText("$p2\AGENTS.md", ($a -replace "`n", "`r`n"), (New-Object Text.UTF8Encoding $false))
  $r = Run @('update', $p2); $after = Get-Content -Raw -Encoding UTF8 "$p2\AGENTS.md"
  Check 'CRLF 项目 update 保留私有内容' ($r.Code -eq 0 -and $after.Contains('我的内容')) ''
}
catch {
  Check '脚本异常' $false $_.Exception.Message
}
finally {
  Set-Location $env:TEMP
  Cleanup
}

$results | Format-Table -AutoSize -Wrap | Out-String -Width 200
$fail = @($results | Where-Object { $_.结果 -eq 'FAIL' }).Count
"FAIL 数: $fail / 共 $($results.Count)"
if ($fail -gt 0) { exit 1 } else { exit 0 }
