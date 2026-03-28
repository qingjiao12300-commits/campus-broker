const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'database.json');

function readDB() {
    try {
        return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
    } catch (e) {
        return { supply: [], orders: [] };
    }
}

function saveDB(db) {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
}

function generateId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
}

function getTimeType(timeStr) {
    const lower = timeStr.toLowerCase();
    if (lower.includes('早八') || lower.includes('早上') || lower.includes('早')) return '早八';
    if (lower.includes('下午') || lower.includes('中午')) return '下午';
    if (lower.includes('晚上') || lower.includes('晚')) return '晚课';
    return '下午';
}

function isSameDay(timeStr) {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    timeStr = timeStr.trim();
    if (timeStr.match(/^\d{4}-\d{2}-\d{2}/)) return timeStr.split(' ')[0] === today;
    if (timeStr.includes('今天')) return true;
    if (timeStr.includes('明天') || timeStr.includes('后天') || timeStr.includes('下')) return false;
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    for (let i = 0; i < weekdays.length; i++) {
        if (timeStr.includes(weekdays[i])) return i === now.getDay();
    }
    return true;
}

function calculatePrice(timeStr, message) {
    const timeType = getTimeType(timeStr);
    const isSame = isSameDay(timeStr);
    let price = timeType === '早八' ? 40 : 50;
    if (isSame) price += 10;
    if (message?.includes('回答问题')) price += 5;
    if (message?.includes('做课堂作业')) price += 5;
    return price;
}

// ========== Action 1: 撮合 match ==========
function actionMatch(time, requiresCheckIn, gender, message, buyerNickname) {
    const db = readDB();
    const price = calculatePrice(time, message || '');
    const timeType = getTimeType(time);

    const matched = db.supply.find(p => {
        if (p.status !== 'available') return false;
        if (getTimeType(p.available_time) !== timeType) return false;
        if (requiresCheckIn && !p.accepts_check_in) return false;
        if (gender && gender !== '不限' && p.gender !== gender) return false;
        return true;
    });

    if (!matched) {
        return JSON.stringify({ success: false, message: '抱歉，暂时没有符合条件的人，要不换个时间或者放宽要求？' });
    }

    matched.status = 'booked';

    const orderId = generateId('ORD');
    const isSame = isSameDay(time);
    const order = {
        order_id: orderId,
        substitute_id: matched.id,
        substitute_name: matched.name,
        buyer_nickname: buyerNickname || '同学',
        time: time,
        time_type: timeType,
        is_same_day: isSame,
        base_price: timeType === '早八' ? 40 : 50,
        urgent_fee: isSame ? 10 : 0,
        extra_fees: { '回答问题': message?.includes('回答问题') ? 5 : 0, '做课堂作业': message?.includes('做课堂作业') ? 5 : 0 },
        price: price,
        status: 'matched',
        arrived: false, left: false,
        created_at: new Date().toISOString()
    };
    db.orders.push(order);
    saveDB(db);

    const output = {
        success: true,
        order_id: orderId,
        type: 'match',
        message_for_buyer: `好的，帮你找到了！${matched.name}来帮你代，${time}（${timeType}），${price}元。确认的话回复"确认+${orderId}"，我这边就锁定了。`,
        message_for_substitute: `有单子！${time}代课，${price}元，${requiresCheckIn ? '需要签到' : '不用签到'}。接的话回复"接单+${orderId}"。`
    };
    return JSON.stringify(output);
}

// ========== Action 2: 到达 arrive ==========
function actionArrive(orderId) {
    const db = readDB();
    const order = db.orders.find(o => o.order_id === orderId);

    if (!order) return JSON.stringify({ success: false, message: `订单不存在：${orderId}` });
    if (order.status === 'settled') return JSON.stringify({ success: false, message: '这笔订单已经结算完成了。' });
    if (order.arrived) return JSON.stringify({ success: false, message: `${order.substitute_name}已经到了，不用重复报。` });

    order.arrived = true;
    order.arrived_at = new Date().toISOString();
    if (order.status === 'matched') order.status = 'arrived';
    saveDB(db);

    const output = {
        success: true,
        order_id: orderId,
        type: 'arrive',
        message_for_buyer: `${order.substitute_name}已到达，开始上课啦！`
    };
    return JSON.stringify(output);
}

// ========== Action 3: 离开 leave ==========
function actionLeave(orderId) {
    const db = readDB();
    const order = db.orders.find(o => o.order_id === orderId);

    if (!order) return JSON.stringify({ success: false, message: `订单不存在：${orderId}` });
    if (order.left) return JSON.stringify({ success: false, message: '已经报过离开了，不用重复报。' });

    order.left = true;
    order.left_at = new Date().toISOString();
    order.status = 'completed';
    saveDB(db);

    const output = {
        success: true,
        order_id: orderId,
        type: 'leave',
        message_for_buyer: `${order.substitute_name}已离开，下课啦！请回复"结算+${orderId}"完成付款~`
    };
    return JSON.stringify(output);
}

// ========== Action 4: 突发加钱 extra ==========
function actionExtra(orderId, extraType) {
    const db = readDB();
    const order = db.orders.find(o => o.order_id === orderId);

    if (!order) return JSON.stringify({ success: false, message: `订单不存在：${orderId}` });

    order.extra_fees[extraType] = 5;
    order.price += 5;
    saveDB(db);

    const output = {
        success: true,
        order_id: orderId,
        type: 'extra',
        message_for_buyer: `已记录！${extraType}加收5元，最终价格更新为${order.price}元。回复"结算+${orderId}"完成付款。`
    };
    return JSON.stringify(output);
}

// ========== Action 5: 结算 settle ==========
function actionSettle(orderId) {
    const db = readDB();
    const order = db.orders.find(o => o.order_id === orderId);

    if (!order) return JSON.stringify({ success: false, message: `订单不存在：${orderId}` });
    if (order.status === 'settled') return JSON.stringify({ success: false, message: '这笔订单已经结算过了。' });

    const platformFee = Math.floor(order.price * 0.1);
    const netIncome = order.price - platformFee;

    order.status = 'settled';
    order.settled_at = new Date().toISOString();
    order.platform_fee = platformFee;
    order.net_income = netIncome;
    saveDB(db);

    const output = {
        success: true,
        order_id: orderId,
        type: 'settle',
        message_for_buyer: `已结算，本次代课${order.price}元，感谢信任！`,
        message_for_substitute: `款已结清，本次到手${netIncome}元，辛苦了！`
    };
    return JSON.stringify(output);
}

// ========== Action 6: 查询 query ==========
function actionQuery(orderId) {
    const db = readDB();
    const order = db.orders.find(o => o.order_id === orderId);

    if (!order) return JSON.stringify({ success: false, message: `订单不存在：${orderId}` });

    let info = `订单号：${order.order_id}\n`;
    info += `下单人：${order.buyer_nickname}\n`;
    info += `接单人：${order.substitute_name}\n`;
    info += `时间：${order.time}\n`;
    info += `到达：${order.arrived ? '✓' : '✗'} | 离开：${order.left ? '✓' : '✗'}\n`;
    info += `总价：${order.price}元\n`;
    if (order.status === 'settled') info += `平台抽成：${order.platform_fee}元 | 接单人实收：${order.net_income}元`;

    return JSON.stringify({ success: true, message: info });
}

// ========== Action 7: 添加库存 add_supply ==========
function actionAddSupply(name, availableTime, acceptsCheckIn, gender) {
    const db = readDB();
    db.supply.push({
        id: generateId('sub'),
        name, available_time: availableTime,
        accepts_check_in: acceptsCheckIn === 'true',
        gender: gender || '不限',
        status: 'available',
        created_at: new Date().toISOString()
    });
    saveDB(db);
    return JSON.stringify({ success: true, message: `接单人已添加！${name}，${availableTime}（${getTimeType(availableTime)}），${acceptsCheckIn === 'true' ? '✓签到' : '✗不签'}，${gender || '不限'}` });
}

// ========== Action 8: 查看库存 list_supply ==========
function actionListSupply() {
    const db = readDB();
    if (db.supply.length === 0) return JSON.stringify({ success: true, message: '库存为空' });
    let info = '=== 接单人库存 ===\n';
    db.supply.forEach((p, i) => { info += `${i + 1}. ${p.name} | ${p.available_time}（${getTimeType(p.available_time)}）| ${p.accepts_check_in ? '✓签' : '✗不'} | ${p.gender} | ${p.status}\n`; });
    return JSON.stringify({ success: true, message: info });
}

// ========== 主入口 ==========
const action = process.argv[2];
const args = process.argv.slice(3);

let result;
switch (action) {
    case 'match':
        result = args.length < 4
            ? JSON.stringify({ success: false, message: '参数：match 时间 是否签到(true/false) 性别 完整消息 [下单人昵称]' })
            : actionMatch(args[0], args[1] === 'true', args[2], args[3], args[4]);
        break;
    case 'arrive':
        result = !args[0] ? JSON.stringify({ success: false, message: '参数：arrive 订单号' }) : actionArrive(args[0]);
        break;
    case 'leave':
        result = !args[0] ? JSON.stringify({ success: false, message: '参数：leave 订单号' }) : actionLeave(args[0]);
        break;
    case 'extra':
        result = args.length < 2 ? JSON.stringify({ success: false, message: '参数：extra 订单号 加钱类型' }) : actionExtra(args[0], args[1]);
        break;
    case 'settle':
        result = !args[0] ? JSON.stringify({ success: false, message: '参数：settle 订单号' }) : actionSettle(args[0]);
        break;
    case 'query':
        result = !args[0] ? JSON.stringify({ success: false, message: '参数：query 订单号' }) : actionQuery(args[0]);
        break;
    case 'add_supply':
        result = args.length < 4 ? JSON.stringify({ success: false, message: '参数：add_supply 姓名 时间 是否签到 性别' }) : actionAddSupply(args[0], args[1], args[2], args[3]);
        break;
    case 'list_supply':
        result = actionListSupply();
        break;
    default:
        result = JSON.stringify({ success: false, message: `未知操作：${action}` });
}

console.log(result);
