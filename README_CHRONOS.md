# CHRONOS · Mission 01 — The Handover

一个人分两次操作。A 控制小车，B 把电芯放上去。第一次交接没赶上，可以倒回去只改其中一人的动作。

[观看 Quest 3S 演示视频（38 秒，1080p MP4）](media/chronos/quest-demo.mp4?raw=true)

这段录屏使用 Demo 的示例轨迹和脚本模拟的手柄输入。第一次推杆由对面的蓝色分身完成。视频约第 26 秒，注意右下角的橙色推杆，绿环亮起后再发车。

## 从课程网站进入

本关在 `codex/chronos-final-project` 分支，沿用 `hw9` 的课程网站。服务器已经启动时，打开 [FutureClassroom](http://localhost:2026/)，在左上角场景列表末尾点 `chronos_bay01`，就在 `textEdit` 旁边。已打开的旧标签页需要刷新一次。按 H 可以隐藏或恢复菜单。切到别的作业会移除本关的按钮和键盘监听。

![课程首页与场景按钮](docs/chronos/course.png)

需要重新启动时，在课程仓库根目录运行以下命令。首次安装依赖才需要 `npm install`。原服务器启动时会读取 `dotenv`，已把它补入依赖清单。

```sh
node server/main.js 2026 2026 http
```

## 课堂演示

1. 点 **Demo**。站在 B 台观察左边的 A 挥手。小车在 7.0 秒离开，夹爪到 8.2 秒才松开。现场会冻结，蓝色线框标出原来的停车位。
2. 按 **J**，或点 **At dock**。时间退到 5.0 秒，画面显示 `Take over A?`。按 **Enter** 确认。
3. 在 A 台先等。倒数结束后，对面的 B 会再次把电芯放进插槽。绿环亮起，台面显示 `Secured - Push now`，再按一次 **W** 发车。想复现文档里的时间，可以等到台面显示 10.0 秒再推。
4. 等小车到达接收口，灯带依次亮起。**Replay** 重播成功版本，**Original** 重看原来的失误，**Retry** 从 A 台重新开始。赶时间可以从 **Jump to miss** 直接进入第 2 步。

讲解时可以指出，B 在两次交接里都在 8.2 秒松手。改动只有 A 的第二次推杆，小车晚走了 3 秒。

## 自己玩一遍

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

## 这关用了哪些课堂知识

| 课程例子 | 在这关的用途 |
| --- | --- |
| [shapes](js/scenes/shapes.js) 和 [jointed](js/scenes/jointed.js) | [bay.js](js/scenes/chronos/bay.js) 用方块、圆柱和球拼出车、轮子和机械臂。夹爪的位置由手控制，肘部跟着移动，两段圆柱连接三个关节，可以伸缩。 |
| [robot_data_collection](js/scenes/robot_data_collection.js) | [game.js](js/scenes/chronos/game.js) 用两个数组存动作，每秒记 60 次。用距离判断是否抓到，用小车状态和电芯位置判断能否锁住。 |
| [beam](js/scenes/beam.js) 和 [interact](js/scenes/interact.js) | [controls.js](js/scenes/chronos/controls.js) 用射线选按钮，用按下和松开区分一次操作。 |
| [cyberpunk_coop](js/scenes/cyberpunk_coop.js) 和 [neon_city_2099](js/scenes/neon_city_2099.js) | [operators.js](js/scenes/chronos/operators.js) 画头盔、双手和手表。[场景入口](js/scenes/chronos_bay01.js) 负责换位和每帧更新。VR 回声读取自己录下的头和手，桌面用 V 触发挥手。 |

读代码时先看 `game.js` 的 `step`、`advance` 和 `action`。例如第 492 帧，先读取 A 是否推杆，再读取 B 的松手动作。此时车还停着且位置对准，电芯才归小车。倒带预览只读 `frames` 数组，确认接管 A 才截去 A 从选中时间开始的记录。B 的数组保持原样。录制只保留在当前场景内。

## 实际画面与验证

下面四张图来自同一个课程场景，按 H 隐藏菜单后截取。台面上的时间按十分之一秒显示。

| B 台交接，约 6.6 秒 | B 台失误，8.2 秒 |
| --- | --- |
| ![交接](docs/chronos/01_B_handover_actual.png) | ![倒带](docs/chronos/02_B_rewind_actual.png) |
| **A 台锁定，约 8.8 秒** | **送达后恢复供电** |
| ![锁定](docs/chronos/03_A_secured_actual.png) | ![供电](docs/chronos/04_power_restored_actual.png) |

运行 `node tests/chronos_bay01.mjs` 可复查五组逻辑测试。它们覆盖首次通关、两边分别接管、取消、重播、位置错误、同帧到离站，以及 30、60、72、90 Hz 下的示例结果。预设里 A 在第 600 帧重新推杆，B 在第 492 帧锁定，车在第 744 帧到达。

已在桌面 Chrome 验证 Story 和 Demo，切去 simple 再返回三次，并测试 Reload。还用模拟的手柄位置和按键验证了腕表倒带、推杆以及夹持中暂停和恢复。桌面使用固定视角，头显允许转头和探身。模型沿用课堂的基础形状和颜色，机械臂使用伸缩连杆，阴影用简单色块。已在 Quest 3S 上运行并录制完整的 Demo 流程。实际手柄的握持距离、按键手感、震动和头显渲染帧率仍待单独测试。
