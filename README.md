# Campus Broker · 校园代课经纪人

Campus Broker 是一个面向校园代课场景的撮合原型。项目实现了本地接单人匹配、订单管理和消息文案生成，并设计了由经纪人在微信中转发消息的工作流。

**项目状态** · 原型阶段，未正式上线。原先依赖的 QClaw 微信接入目前已不可用（Qclaw已停运），仍可通过Openclaw、Muse等Agent实现相同效果。

## 原微信工作流

原型设计中，QClaw 通过微信私聊接收经纪人转来的需求，并把结果发回同一个窗口。经纪人负责所有与下单同学和接单同学的消息往返。

1. 下单同学通过微信私聊经纪人，发来代课需求。
2. 经纪人把需求转发到自己与 QClaw 的微信私聊窗口。
3. QClaw 提取需求条件，调用本地订单脚本查询接单人库存。找到合适的人后，脚本创建订单并生成给双方的通知文案。
4. QClaw 通过微信把两条消息都发回经纪人。经纪人再把一条转发给接单同学，另一条转发给下单同学。
5. 两位同学回复后，经纪人把双方的回复再转发给 QClaw，供其跟进该订单。

## 技术架构

主流程以 Node.js 运行，通过内置的 `fs` 和 `path` 读写本地 JSON。`database.json` 中的 `supply` 保存接单人及其可用信息，`orders` 保存订单明细、履约状态和结算金额。命令行脚本可以脱离 QClaw 单独运行。

| 文件 | 用途 |
| --- | --- |
| [`booking-bot/prompt.md`](booking-bot/prompt.md) | QClaw 订单操作指令和消息模板 |
| [`booking-bot/order_manager.js`](booking-bot/order_manager.js) | 订单和接单人库存管理，输出 JSON |
| [`booking-bot/database.json`](booking-bot/database.json) | 本地接单人和订单数据 |
| [`skills/campus-broker/SKILL.md`](skills/campus-broker/SKILL.md) | 自然语言触发、信息提取和调用 `match.js` 的说明 |
| [`booking-bot/match.js`](booking-bot/match.js)、[`booking-bot/match.py`](booking-bot/match.py) | 独立撮合脚本，按课程、具体时间、预算和签到要求匹配 |

## 本地演示

安装 Node.js，在仓库根目录运行下列 PowerShell 命令。演示只使用 Node.js 内置模块，涵盖添加演示库存、撮合、到达、离开、加价、结算记账和查单。命令会修改 `booking-bot/database.json`，请在开发副本中运行。

```powershell
node booking-bot/order_manager.js list_supply
node booking-bot/order_manager.js add_supply "演示接单人" "明天早八" true "不限"

$order = node booking-bot/order_manager.js match "明天早八" true "不限" "明天早八，需要签到" "演示下单人" | ConvertFrom-Json
if (-not $order.success) { throw $order.message }
$orderId = $order.order_id

node booking-bot/order_manager.js arrive $orderId
node booking-bot/order_manager.js leave $orderId
node booking-bot/order_manager.js extra $orderId "回答问题"
node booking-bot/order_manager.js settle $orderId
node booking-bot/order_manager.js query $orderId
```

`match` 返回订单号和给双方的回复文案。示例完成后，`query` 会显示到达、离开和结算金额。脚本按库存顺序选取首个符合条件的接单人，因此已有库存时，示例可能选到其他符合条件的记录。

[`prompt.md`](booking-bot/prompt.md) 和 [`SKILL.md`](skills/campus-broker/SKILL.md) 保留了原型阶段的 QClaw 调用方式和交互指令。

## 订单和报价

| 命令 | 行为 |
| --- | --- |
| `match 时间 是否签到 性别 完整消息 [下单人昵称]` | 按时段、签到能力和性别选人，创建 `matched` 订单并占用库存 |
| `arrive 订单号` | 记录到达，正常流程进入 `arrived` |
| `leave 订单号` | 记录离开并标记 `completed` |
| `extra 订单号 加价原因` | 记录一项加价并给总价增加 5 元 |
| `settle 订单号` | 标记 `settled`，记录平台抽成和接单人实收 |
| `query 订单号` | 查看履约进度、报价和结算信息 |
| `add_supply 姓名 可用时间 是否签到 性别` | 添加可用的接单人记录 |
| `list_supply` | 查看接单人库存和占用状态 |

签到参数使用 `true` 或 `false`，性别可填 `不限`。订单管理入口的基础价为早八 40 元、下午及晚课 50 元。当天加急加 10 元。下单消息里出现「回答问题」或「做课堂作业」时，每项加 5 元。结算时按总价的 10% 向下取整计算平台抽成。

## 当前实现边界

- **撮合时间**。订单管理入口只比较早八、下午和晚课三个时段，可能选到不同日期的库存。独立撮合脚本使用更细的匹配条件，但要求供给记录包含 `course_type` 和 `expected_price`。当前库存结构及 `add_supply` 写入的记录缺少这两个字段。
- **订单确认**。原微信工作流包含经纪人向 QClaw 回传回复的环节。当前仓库的 `match` 创建订单时会立即占用库存，订单脚本尚未提供处理「确认」和「接单」的命令，也未实现预留超时释放库存。
- **通知和付款**。本地命令行输出给双方的消息文案，并记录结算金额和状态。付款属于仓库之外的环节。
- **数据写入**。脚本读取和覆盖写入整份 JSON。并发命令可能覆盖彼此的更新，重复的 `extra` 命令也会重复增加总价。

## 后续改进方向

统一两个入口的撮合规则，按实际日期和时间段匹配，补齐确认、拒绝和超时释放。单机试运营可用 SQLite 替换 JSON 主存储，将档期预留与创建订单放进同一事务，并约束同一档期最多有一个有效占用。
