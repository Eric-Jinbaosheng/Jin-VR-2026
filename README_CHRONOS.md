# CHRONOS · 三关操作指南

**[观看三关完整演示（1 分 25 秒，1080p MP4）](media/chronos/three-missions.mp4?raw=true)** · [下载中文字幕](media/chronos/three-missions.zh.srt?raw=true)

视频使用脚本控制游戏操作，结合了 Quest 3S 真机录屏和同一项目的桌面回放。00:04 看第一关推杆发车，00:31 进入第二关，00:50 分屏对比晚一秒松手的效果，00:55 看第三关如何与两个过去的自己合作。

打开 [课程网站](http://localhost:2026/)，选择 **chronos_bay01**。入口名称和第一关的操作保持不变。选 **Story** 从第一关开始，成功后选 **Next** 进入下一关。选 **Missions** 可以直接进入任意一关。每关重新从 0 秒开始，前一关的动作不会带到新关。

| 关卡 | 先录什么 | 再做什么 | Demo 中按 J 回到 |
| --- | --- | --- | --- |
| 01 The Handover | A 送车 | B 装车 | 5.0 秒。接管 A，等锁好再发车 |
| 02 The Gate | B 拉门 | A 开车过门 | 6.5 秒。接管 B，等车尾离开再松手 |
| 03 Reactor Recovery | A 接地，B 转运 | C 跟飞照射 | 9.5 秒。接管 C，等锁环闭合再松手 |

**Story** 由玩家自己录制。**Demo** 使用示例输入，**Jump** 直接跑到这组输入的首次事故。**Replay** 重算最近的成功版本，**Original** 重算第一次联合执行失败的版本。首次就通过时没有 Original。**Retry** 清空本关记录，**Menu** 回到本关菜单。录制保存在当前场景的内存中。

## Mission 01 · The Handover

一个人分两次操作。A 控制小车，B 把电芯放上去。第一次交接没赶上，可以倒回去只改其中一人的动作。

[观看 Quest 3S 演示视频（38 秒，1080p MP4）](media/chronos/quest-demo.mp4?raw=true)

这段录屏使用 Demo 的示例轨迹和脚本模拟的手柄输入。第一次推杆由对面的蓝色分身完成。视频约第 26 秒，注意右下角的橙色推杆，绿环亮起后再发车。

### 从课程网站进入

本关在 `final-project` 分支，沿用 `hw9` 的课程网站。服务器已经启动时，打开 [FutureClassroom](http://localhost:2026/)，在左上角场景列表末尾点 `chronos_bay01`，就在 `textEdit` 旁边。已打开的旧标签页需要刷新一次。按 H 可以隐藏或恢复菜单。切到别的作业会移除本关的按钮和键盘监听。

![课程首页与场景按钮](docs/chronos/course.png)

需要重新启动时，在课程仓库根目录运行以下命令。首次安装依赖才需要 `npm install`。原服务器启动时会读取 `dotenv`，已把它补入依赖清单。

```sh
node server/main.js 2026 2026 http
```

### 课堂演示

1. 点 **Demo**。站在 B 台观察左边的 A 挥手。小车在 7.0 秒离开，夹爪到 8.2 秒才松开。现场会冻结，蓝色线框标出原来的停车位。
2. 按 **J**，或点 **At dock**。时间退到 5.0 秒，画面显示 `Take over A?`。按 **Enter** 确认。
3. 在 A 台先等。倒数结束后，对面的 B 会再次把电芯放进插槽。绿环亮起，台面显示 `Secured - Push now`，再按一次 **W** 发车。想复现文档里的时间，可以等到台面显示 10.0 秒再推。
4. 等小车到达接收口，灯带依次亮起。**Replay** 重播成功版本，**Original** 重看原来的失误，**Retry** 从 A 台重新开始。赶时间可以从 **Jump to miss** 直接进入第 2 步。

讲解时可以指出，B 在两次交接里都在 8.2 秒松手。改动只有 A 的第二次推杆，小车晚走了 3 秒。

### 自己玩一遍

- **A 台**　点 Story，再按 Enter 录制。V 可挥手，按一下 W 让车进站。到站后建议多等 6 到 8 秒，给之后的 B 留出时间。再按一下 W 发车。等出现 `A saved`，按 Enter 换台。
- **B 台**　可以先试动夹爪。按 Enter 开始倒数。夹爪初始在电芯正上方，按 Q 降到底，按住空格抓取，按 E 抬高。向左下拖鼠标，或用方向键移动，观察下方 Offset 到 4 cm 以内。按 Q 降低，出现 `Release to lock` 时松开空格。也可用滚轮调整高度。松早了会保留电芯，重新按住空格再松手即可。**Sample A** 可跳过录 A，直接练习 B。
- **倒带**　按 F 暂停，拖时间条或用左右键预览。J 跳到到站时刻，K 跳到发车前。A 和 B 键选择接管哪一台，Enter 确认，Esc 取消并回到原时刻。T 收起或展开表盘，收表后也可点击对面的回声。第一次单独录 A 时只能暂停、继续或重录。

### VR 手柄

沿用课程原有的头显连接方式，在同一页面进入沉浸模式。使用双手柄。右手射线指向菜单或台面按钮，扣右扳机选择。右 A 键确认，右 B 键取消，左 Y 键重新对正。

| 位置 | 操作 |
| --- | --- |
| A 台 | 右手贴近橙色手柄，握住右 Grip 向前推约 16 cm，再松手。下一次要重新握住。 |
| B 台 | 按住右 Grip 移动夹爪。松开 Grip 可重新找手位。右扳机负责夹住和释放电芯。 |
| 腕表 | 左 X 冻结。按住左扳机展开腕表，右手射线指向外圈，按住右 Grip 逆时针转动以倒退。左摇杆可微调。松开左扳机，选择对面回声或 Take A，再按右 A 确认。 |

### 这关用了哪些课堂知识

| 课程例子 | 在这关的用途 |
| --- | --- |
| [shapes](js/scenes/shapes.js) 和 [jointed](js/scenes/jointed.js) | [bay.js](js/scenes/chronos/bay.js) 用方块、圆柱和球拼出车、轮子和机械臂。夹爪的位置由手控制，肘部跟着移动，两段圆柱连接三个关节，可以伸缩。 |
| [robot_data_collection](js/scenes/robot_data_collection.js) | [game.js](js/scenes/chronos/game.js) 用两个数组存动作，每秒记 60 次。用距离判断是否抓到，用小车状态和电芯位置判断能否锁住。 |
| [beam](js/scenes/beam.js) 和 [interact](js/scenes/interact.js) | [controls.js](js/scenes/chronos/controls.js) 用射线选按钮，用按下和松开区分一次操作。 |
| [cyberpunk_coop](js/scenes/cyberpunk_coop.js) 和 [neon_city_2099](js/scenes/neon_city_2099.js) | [operators.js](js/scenes/chronos/operators.js) 画头盔、双手和手表。[场景入口](js/scenes/chronos_bay01.js) 负责换位和每帧更新。VR 回声读取自己录下的头和手，桌面用 V 触发挥手。 |

读代码时先看 `game.js` 的 `step`、`advance` 和 `action`。例如第 492 帧，先读取 A 是否推杆，再读取 B 的松手动作。此时车还停着且位置对准，电芯才归小车。倒带预览只读 `frames` 数组，确认接管 A 才截去 A 从选中时间开始的记录。B 的数组保持原样。录制只保留在当前场景内。

### 实际画面与验证

下面四张图来自同一个课程场景，按 H 隐藏菜单后截取。台面上的时间按十分之一秒显示。

| B 台交接，约 6.6 秒 | B 台失误，8.2 秒 |
| --- | --- |
| ![交接](docs/chronos/01_B_handover_actual.png) | ![倒带](docs/chronos/02_B_rewind_actual.png) |
| **A 台锁定，约 8.8 秒** | **送达后恢复供电** |
| ![锁定](docs/chronos/03_A_secured_actual.png) | ![供电](docs/chronos/04_power_restored_actual.png) |

运行 `node tests/chronos_bay01.mjs` 可复查五组逻辑测试。它们覆盖首次通关、两边分别接管、取消、重播、位置错误、同帧到离站，以及 30、60、72、90 Hz 下的示例结果。预设里 A 在第 600 帧重新推杆，B 在第 492 帧锁定，车在第 744 帧到达。

已在桌面 Chrome 验证 Story 和 Demo，切去 simple 再返回三次，并测试 Reload。还用模拟的手柄位置和按键验证了腕表倒带、推杆以及夹持中暂停和恢复。桌面使用固定视角，头显允许转头和探身。模型沿用课堂的基础形状和颜色，机械臂使用伸缩连杆，阴影用简单色块。已在 Quest 3S 上运行并录制完整的 Demo 流程。实际手柄的握持距离、按键手感、震动和头显渲染帧率仍待单独测试。

## Mission 02 · The Gate

**快速演示**　选 Demo，或点 Jump to gate stop。7.0 秒时车头已经穿过，后轮旁出现红叉。按 **J → Enter** 接管 B，按住空格等倒数结束，看到 **Tail clear** 再松开。Quest 用右 A 确认，先让按键回中，再扣住右 Trigger。接管会保留当时的把手高度。

| A 台过门，约 6.4 秒 | 7.0 秒停车，差 0.72 秒 |
| --- | --- |
| ![开门和夹爪](docs/chronos/02_gate_open_actual.png) | ![车尾触发保护](docs/chronos/02_tail_blocked_actual.png) |

### 自己录制

1. **B 台**　可先试握。按 REC B 后归位并倒数。按 Q 降低夹爪，方向键或鼠标拖动对准橙色把手。按住空格闭爪，用 E 上提，双绿灯亮起后再保持约四秒。松空格，选 Save B 和 Switch to A。练习中的线框车只提示通过所需的时间。Quest 握右 Grip 移动夹爪，右 Trigger 夹紧，手上抬约 15 厘米，松 Grip 可以重新找手位。
2. **A 台**　选 Start A。按 W 让车到等候位，再按 W 发车。Quest 用第一关的橙色推杆。观察 B 的手、门灯和后轮。小车直到车尾通过才算安全。若 A 来得太迟，可以按 K 退至第二推之前，再用左箭头多退一些，接管 A 提早发车。
3. **时间判定**　每秒 60 步。门需要持续上拉 48 步。小车第二次发车后每步前进 1 厘米，车中心处在 52 到 162 厘米时必须每步都开着门。示例中 A 在第 30 和 300 步推杆，B 第 420 步松开，离第 463 步清尾还差 43 步。只把 B 的松手改到 480，车在 514 到站。保留 B，改 A 在 246 发车，车在 460 到站。

## Mission 03 · Reactor Recovery

**快速演示**　选 Demo，或点 Jump to link loss。B 已经把电芯放好，原版 C 提前松开，10.4 秒失锁。按 **J → Enter** 接管 C，按住空格，看到 **Link secure** 才松手。Quest 确认后先回中，再握右 Grip 并扣住右 Trigger，保持到倒数结束。示例切点在横移结束后，完整 Story 需要亲自跟飞。

| C 台同时看到 A 和 B | 落座后仍需持续照射 |
| --- | --- |
| ![双回声与移动信标](docs/chronos/03_dual_echo_actual.png) | ![失锁和未闭合的锁环](docs/chronos/03_link_lost_actual.png) |

### 自己录制

1. **Record A**　按 W 送车。接地后建议等九秒，再按 W 离开并保存。早走会如实记录。选 Switch to B。也可以从菜单用 Sample A 直接练 B。
2. **Start B**　等待到站，按 Q 降到车顶，按住空格并用 E 抬高。向右上方慢慢拖动约两三秒，让电芯到达插座上方。偏移小于 4.5 厘米后按 Q 放低，等 Release to seat 再松空格。Quest 沿用第一关的 Grip 和 Trigger。此时的 Practice link 仅供演练，C 轨仍为空。闭锁演练结束后选 Record C。
3. **GO**　从 C 台看两个过去的自己一起工作。按住空格开光束，拖鼠标或用方向键跟随白环向左、略上、再略下移动。Quest 用右 Grip 建立相对手位，松开 Grip 悬停，右 Trigger 独立控制照射。飞偏时看箭头。桌面的 ΔY 和 ΔZ 是目标减当前位置，正数分别表示向上、向右。
4. **终锁**　抓取前先照准半秒。光束允许连续短暂偏离 12 步，第 13 步失锁。B 放下电芯后保持接地与照射至少一秒，等插座和反应堆依次亮起。示例中第 600 步落座，612 断光，624 保护停机。修正 C 后 660 通电，690 才松开。A 和 B 的输入完全保留。

![反应堆恢复供电](docs/chronos/03_restored_actual.png)

## 两关共用的倒带方法

- **桌面**　F 冻结，T 切换表盘。拖时间条、滚轮或左右键预览，J 跳建议点，K 跳关键动作前。A、B、C 选已录角色，Enter 确认，Esc 放弃预览。正在持续夹持或照射时，重新按住空格再倒数。H 隐藏或恢复菜单。
- **Quest**　左 X 冻结，按左 Trigger 展开腕表，右 Grip 旋转或左摇杆微调。收表后用右 Trigger 点回声、台牌或 Take 按钮，右 A 确认，右 B 取消，左 Y 重新对正。追踪中断后要先松开按键，恢复时按提示重新握持。
- **重算**　[关卡流程](js/scenes/chronos/campaign.js) 在接管第 k 步时只保留该角色第 k 步前的输入，从第 k−1 步的世界继续。其他角色的完整数组不变。[闸门](js/scenes/chronos/gate.js) 逐步检查整车占用。[反应堆](js/scenes/chronos/reactor.js) 根据实际夹爪路径重新算信标，改动 B 的节奏可能让原 C 轨失锁。

## 验证范围

五张新增图片都是桌面 Chrome 运行截图。过门、双回声及两次失败使用 Demo 示例轨迹。通电图使用示例 A、B 和从 9.5 秒接管后的键盘输入。第一关原视频为 Quest 3S 录屏。

用浏览器自动操作键盘和鼠标，从空轨道完成第二、三关 Story。另用示例接管连续跑过三轮 01 → 02 → 03 → Retry → 01，检查了 Replay、Original、切走场景和返回。模拟手柄验证了 B、C 持续动作接管以及追踪丢失后的恢复。新关尚待在 Quest 上确认手柄可达范围、长时间握持、双眼遮挡和双回声帧率。灯光与金属质感沿用课程的基础形体、色块和透明度。

```sh
node tests/chronos_bay01.mjs
node tests/chronos_bay02.mjs
node tests/chronos_bay03.mjs
node tests/chronos_campaign.mjs
```

四组脚本检查了每步事件、边界时刻、分支隔离、追踪输入的复制以及换关清空。30、60、72、90 Hz 的用例验证相同输入产生相同结果，实际设备渲染帧率需要单独测量。
