"""Chinese page text (ZH dict) for the Lab 06 site. Same keys, same shapes as EN in i18n/strings.py.

Loaded by i18n/strings.py. Paths, URLs, HTML tags, code and identifiers stay as they are; {n} in
quiz_intro is a placeholder filled by build_site.py.
"""
from __future__ import annotations

COURSE_URL = "https://github.com/yongfu-li/eda-learning"

ZH = {
    "lang": "zh",
    "title": "Lab 06 — DRC 违规 · EDA 的 DRC",
    "description": "EDA 的 DRC 课程的 Lab 06：一次签核运行把整个规则 deck 收集成一个标记列表，用五个简短的动画课程讲述，并配有交互式浏览器 lab、Python 检查程序和测验。",
    "crumb": "EDA 的 DRC · <strong>Lab 06</strong>",
    "toc_label": "本页内容",
    "langs_aria": "语言",
    "nav_lessons": "课程",
    "nav_lab": "交互 lab",
    "nav_implement": "实现",
    "nav_quiz": "测验",
    "nav_transcript": "文稿",
    "theme_dark": "深色",
    "theme_light": "浅色",
    "theme_label": "切换浅色 / 深色主题",
    "theme_toggle_title": "浅色 / 深色主题（会记住；也适用于课程和 lab）",
    "eyebrow": "Lab 06 · 违规标记",
    "h1": "DRC 违规",
    "lead": "一次真正的签核运行在一遍中执行整个规则 deck 并在一个列表中报告每个违规。这个 lab 构建那个列表：先宽度记录，然后间距，最后包含，每条都携带产生它的规则 deck 中规则的规则 id —— 而 deck 的布尔命中留在外。五个简短课程讲述这个故事，然后浏览器 lab 让你自己运行收集。",
    "lessons_h2": "动画课程",
    "lessons_intro": "五个简短课程，在浏览器中实时绘制并由语音讲述。下一个会自动开始；出现问题时暂停并猜一猜。语音跟随本页语言，每个课程下方的字幕菜单也提供其他语言。",
    "lessons_title": "动画课程",
    "part_titles": ["一次运行，一个列表", "收集流程", "规则 id", "一个列表，三条记录", "布尔陷阱及下一步"],
    "lab_h2": "交互 lab",
    "lab_img_alt": "DRC 违规浏览器 lab：五个图形的小芯片、带规则 id 列和计数徽章的标记表",
    "lab_intro": "在浏览器中直接运行和玩玩：",
    "lab_items": [
        "在小芯片上按下收集：标记表逐行填充，计数徽章显示 3。",
        "自上而下读规则 id 列：W.M1、S.M1、E.VIA_M2 —— 先宽度，然后间距，最后包含。",
        "选择一个图形，用箭头移动或调整其大小，然后再次按下收集：一次编辑会取消之前的运行。",
        "加载示例文件并看计数变化 —— 布尔排除布局收集 0 条记录。",
    ],
    "lab_outro": "九个挑战，从 Intro 到 Stretch，检查你构建的东西，而不是你按下的按钮。加载时、从预设或从 study reveal 都不会通过，运行后的编辑会取消那个运行。",
    "lab_btn": "打开 lab",
    "impl_h2": "实现（Track A）",
    "impl_intro": f'你自己根据书面规则编写 <code>collect_violations</code>，并用基准答案检查它。下面的命令在 <a href="{COURSE_URL}">课程仓库</a> 中运行，从 <code>courses/learn_drc/module02-03-violation-markers/</code> 开始。',
    "files": [
        ("examples/tiny_drc.json", "五个图形、三层和八规则 deck（canonical）"),
        ("examples/violation_markers_check.py", "基准自检；--impl 检查你的代码，--vs-node 与 JavaScript 比较，--json 输出课程数据"),
        ("examples/ex_boolean_excluded.json", "存在布尔命中，零几何违规：收集报告 0"),
        ("examples/ex_collect_order.json", "deck 把间距规则列在第一：列表仍以宽度开头"),
        ("examples/ex_equal_limit.json", "三种类型都恰好达到 limit：0 个违规（相等通过）"),
        ("examples/ex_enclosure_detail.json", "任意通过优先、第一个失败外层的 detail、null detail"),
        ("examples/ex_touching.json", "x-touching 违规（间隙 0）；y-touching 不形成对"),
    ],
    "quiz_h2": "测验",
    "quiz_intro": "{n} 个关于本 lab 的快速问题。为每个问题选一个答案，然后检查。",
    "quiz_check": "检查我的答案",
    "quiz_reset": "重置",
    "quiz_pass": "通过",
    "quiz_fail": "再试一次",
    "quiz_true": "正确",
    "quiz_false": "错误",
    "transcript_summary": "完整旁白文稿",
    "footer": f'EDA 的 DRC 课程的 Lab 06，来自 <a href="{COURSE_URL}">EDA Algorithms Platform</a>（CC BY 4.0）。审查构建，尚未合并进课程仓库。',
    # lab page header (the lab itself is translated with i18n/<lang>/lab_strings.py and i18n/<lang>/violation-markers-strings.js)
    "lab_brand": "EDA 的 DRC · Lab 06",
    "lab_nav_home": "Lab 06 主页",
    "lab_nav_lessons": "动画课程",
    "lab_footer": f'Lab 06 · DRC 违规 —— 属于 <a href="{COURSE_URL}">EDA Algorithms Platform</a> 的 DRC 课程（CC BY 4.0）。',
}
