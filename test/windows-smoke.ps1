# T001 Windows 实测：在 PowerShell 里通过全局链接的 ai-kit（npm link）跑全部命令
# 路径故意含空格和中文
$ErrorActionPreference = 'Continue'
$root = Join-Path $env:TEMP 'ai kit 测试 T001'
if (Test-Path $root) { Remove-Item -Recurse -Force $root }
New-Item -ItemType Directory $root | Out-Null
$results = New-Object System.Collections.ArrayList
function Check($name, $ok, $detail) {
  [void]$results.Add([pscustomobject]@{ 项 = $name; 结果 = $(if ($ok) { 'PASS' } else { 'FAIL' }); 说明 = $detail })
}
function Run($argsList) {
  $o = & ai-kit @argsList 2>&1 | Out-String
  return [pscustomobject]@{ Code = $LASTEXITCODE; Out = ($o -replace ([string][char]27 + '\[[0-9;]*m'), '') }
}

# 1 基础
$r = Run @('--version'); Check '--version' ($r.Code -eq 0 -and $r.Out.Trim() -match '^\d+\.\d+\.\d+$') $r.Out.Trim()
$r = Run @('--help'); Check '--help' ($r.Code -eq 0 -and $r.Out.Contains('task new')) "退出码 $($r.Code)"
$r = Run @('nosuchcmd'); Check '未知命令返回非零' ($r.Code -ne 0) "退出码 $($r.Code)"

# 2 init：目录不存在，含空格和中文
$proj = Join-Path $root '项目 一'
$r = Run @('init', $proj)
Check 'init 新目录' ($r.Code -eq 0 -and (Test-Path "$proj\AGENTS.md") -and (Test-Path "$proj\.git")) "退出码 $($r.Code)"
Check 'init 重复被拒绝' ((Run @('init', $proj)).Code -ne 0) ''
$agents = Get-Content -Raw -Encoding UTF8 "$proj\AGENTS.md"
Check 'AGENTS.md 中文未乱码' ($agents.Contains('多 AI 协作协议')) ''
Check '.ai-kit.json 版本' ((Get-Content -Raw "$proj\.ai-kit.json") -match '"kitVersion"') ''

# 3 doctor
$r = Run @('doctor', $proj); Check 'doctor 完整项目' ($r.Code -eq 0) "退出码 $($r.Code)"
$empty = Join-Path $root '空目录'; New-Item -ItemType Directory $empty | Out-Null
$r = Run @('doctor', $empty); Check 'doctor 空目录报错' ($r.Code -ne 0) "退出码 $($r.Code)"

# 4 提交一次，测 task 命令
Push-Location $proj
git config user.name t; git config user.email t@t
git add -A 2>$null; git commit -qm init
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
git switch -q $base

# 5 在 worktree 里改文件并提交，再 remove
Set-Content -Encoding UTF8 -Path "$wt1\a.txt" -Value '内容'
git -C $wt1 add -A 2>$null; git -C $wt1 commit -qm "feat($id1): x"
$r = Run @('task', 'remove', $id1); Check 'task remove' ($r.Code -eq 0 -and -not (Test-Path $wt1)) "退出码 $($r.Code)"
git merge -q --no-ff "task/$id1" -m merge 2>$null
git branch -d "task/$id1" 2>$null | Out-Null
Check '合并后可删除分支' (-not (git branch --list "task/$id1")) ''

# 6 显式 ID + --base + --dir
$r = Run @('task', 'new', 'X9', '--base', $base, '--dir', (Join-Path $root 'custom 目录'))
Check 'task new 显式 ID/--dir' ($r.Code -eq 0 -and (Test-Path (Join-Path $root 'custom 目录\AGENTS.md'))) "退出码 $($r.Code)"
Run @('task', 'remove', 'X9') | Out-Null

# 7 update
$r = Run @('update', $proj); Check 'update' ($r.Code -eq 0) "退出码 $($r.Code)"
Check 'update 后无多余改动' (-not (git status --porcelain --untracked-files=no | Where-Object { $_ -notmatch '\.ai-kit\.json' })) ((git status --porcelain) -join ';')

# 8 doctor 对流程的警告（直接在主分支提交一个未合并的 task 分支）
git switch -q -c task/Z1; Set-Content -Path z.txt -Value z; git add -A 2>$null; git commit -qm 'feat(Z1): z'; git switch -q $base
$r = Run @('doctor', $proj); Check 'doctor 警告未合并任务分支' ($r.Out.Contains('task/Z1') -or $r.Out.Contains('尚未合并')) ''
Pop-Location

# 9 CRLF：用 CRLF 的 AGENTS.md 升级，项目内容保留
$p2 = Join-Path $root 'crlf项目'; $null = Run @('init', $p2)
$a = Get-Content -Raw -Encoding UTF8 "$p2\AGENTS.md"
$a = ($a -replace "`r`n", "`n") + "`n## 项目私有`n我的内容`n"
[IO.File]::WriteAllText("$p2\AGENTS.md", ($a -replace "`n", "`r`n"), (New-Object Text.UTF8Encoding $false))
$r = Run @('update', $p2); $after = Get-Content -Raw -Encoding UTF8 "$p2\AGENTS.md"
Check 'CRLF 项目 update 保留私有内容' ($r.Code -eq 0 -and $after.Contains('我的内容')) ''

$results | Format-Table -AutoSize -Wrap | Out-String -Width 200
$fail = ($results | Where-Object { $_.结果 -eq 'FAIL' }).Count
"FAIL 数: $fail / 共 $($results.Count)"
