const fs = require('fs');
const path = require('path');

// 时间转换函数
function parseTime(timeStr) {
    const now = new Date();
    const today = now.toISOString().split('T')[0];

    // 清理字符串
    timeStr = timeStr.trim();

    // 精确匹配标准格式：2026-03-28 08:00 或 2026-03-28 08:00:00
    const stdMatch = timeStr.match(/^(\d{4}-\d{2}-\d{2})\s*(\d{1,2}):?(\d{2})?$/);
    if (stdMatch) {
        const date = stdMatch[1];
        const hour = stdMatch[2].padStart(2, '0');
        const minute = stdMatch[3] ? stdMatch[3].padStart(2, '0') : '00';
        return `${date} ${hour}:${minute}`;
    }

    // 自然语言时间
    let targetDate = today;
    let hour = '08:00'; // 默认早八

    // 日期部分
    if (timeStr.includes('明天')) {
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        targetDate = tomorrow.toISOString().split('T')[0];
    } else if (timeStr.includes('后天')) {
        const dayAfter = new Date(now);
        dayAfter.setDate(dayAfter.getDate() + 2);
        targetDate = dayAfter.toISOString().split('T')[0];
    } else if (timeStr.includes('下周一')) {
        const nextMonday = new Date(now);
        const dayOfWeek = nextMonday.getDay();
        const daysUntilMonday = dayOfWeek === 0 ? 1 : 8 - dayOfWeek;
        nextMonday.setDate(nextMonday.getDate() + daysUntilMonday);
        targetDate = nextMonday.toISOString().split('T')[0];
    } else if (timeStr.includes('下周二')) {
        const nextTue = new Date(now);
        const dayOfWeek = nextTue.getDay();
        nextTue.setDate(nextTue.getDate() + (dayOfWeek === 0 ? 2 : 9 - dayOfWeek));
        targetDate = nextTue.toISOString().split('T')[0];
    } else if (timeStr.includes('下周三')) {
        const nextWed = new Date(now);
        const dayOfWeek = nextWed.getDay();
        nextWed.setDate(nextWed.getDate() + (dayOfWeek === 0 ? 3 : 10 - dayOfWeek));
        targetDate = nextWed.toISOString().split('T')[0];
    } else if (timeStr.includes('下周四')) {
        const nextThu = new Date(now);
        const dayOfWeek = nextThu.getDay();
        nextThu.setDate(nextThu.getDate() + (dayOfWeek === 0 ? 4 : 11 - dayOfWeek));
        targetDate = nextThu.toISOString().split('T')[0];
    } else if (timeStr.includes('下周五')) {
        const nextFri = new Date(now);
        const dayOfWeek = nextFri.getDay();
        nextFri.setDate(nextFri.getDate() + (dayOfWeek === 0 ? 5 : 12 - dayOfWeek));
        targetDate = nextFri.toISOString().split('T')[0];
    } else if (timeStr.includes('下周六')) {
        const nextSat = new Date(now);
        const dayOfWeek = nextSat.getDay();
        nextSat.setDate(nextSat.getDate() + (dayOfWeek === 0 ? 6 : 13 - dayOfWeek));
        targetDate = nextSat.toISOString().split('T')[0];
    } else if (timeStr.includes('下周日') || timeStr.includes('下周天')) {
        const nextSun = new Date(now);
        const dayOfWeek = nextSun.getDay();
        nextSun.setDate(nextSun.getDate() + (dayOfWeek === 0 ? 7 : 14 - dayOfWeek));
        targetDate = nextSun.toISOString().split('T')[0];
    } else if (timeStr.includes('周一')) {
        const nextMon = new Date(now);
        const dayOfWeek = nextMon.getDay();
        nextMon.setDate(nextMon.getDate() + (dayOfWeek === 1 ? 7 : 1 - dayOfWeek));
        targetDate = nextMon.toISOString().split('T')[0];
    } else if (timeStr.includes('周二')) {
        const nextTue = new Date(now);
        const dayOfWeek = nextTue.getDay();
        nextTue.setDate(nextTue.getDate() + (dayOfWeek === 2 ? 7 : 2 - dayOfWeek));
        targetDate = nextTue.toISOString().split('T')[0];
    } else if (timeStr.includes('周三')) {
        const nextWed = new Date(now);
        const dayOfWeek = nextWed.getDay();
        nextWed.setDate(nextWed.getDate() + (dayOfWeek === 3 ? 7 : 3 - dayOfWeek));
        targetDate = nextWed.toISOString().split('T')[0];
    } else if (timeStr.includes('周四')) {
        const nextThu = new Date(now);
        const dayOfWeek = nextThu.getDay();
        nextThu.setDate(nextThu.getDate() + (dayOfWeek === 4 ? 7 : 4 - dayOfWeek));
        targetDate = nextThu.toISOString().split('T')[0];
    } else if (timeStr.includes('周五')) {
        const nextFri = new Date(now);
        const dayOfWeek = nextFri.getDay();
        nextFri.setDate(nextFri.getDate() + (dayOfWeek === 5 ? 7 : 5 - dayOfWeek));
        targetDate = nextFri.toISOString().split('T')[0];
    } else if (timeStr.includes('周六')) {
        const nextSat = new Date(now);
        const dayOfWeek = nextSat.getDay();
        nextSat.setDate(nextSat.getDate() + (dayOfWeek === 6 ? 7 : 6 - dayOfWeek));
        targetDate = nextSat.toISOString().split('T')[0];
    } else if (timeStr.includes('周日') || timeStr.includes('天')) {
        const nextSun = new Date(now);
        const dayOfWeek = nextSun.getDay();
        nextSun.setDate(nextSun.getDate() + (dayOfWeek === 0 ? 7 : 7 - dayOfWeek));
        targetDate = nextSun.toISOString().split('T')[0];
    }

    // 时间部分
    if (timeStr.includes('早八')) {
        hour = '08:00';
    } else if (timeStr.includes('上午') || timeStr.includes('早上')) {
        hour = '09:00';
    } else if (timeStr.includes('中午')) {
        hour = '12:00';
    } else if (timeStr.includes('下午')) {
        hour = '14:00';
    } else if (timeStr.includes('晚上') || timeStr.includes('晚')) {
        hour = '19:00';
    }

    return `${targetDate} ${hour}`;
}

// 标准化时间（数据库用统一格式存储）
function normalizeTime(timeStr) {
    return parseTime(timeStr);
}

// 匹配函数
function matchAndBook(course, time, requiresCheckIn, budget) {
    const dbPath = path.join(__dirname, 'database.json');

    let db;
    try {
        db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
    } catch (e) {
        return '系统错误：找不到数据库文件。';
    }

    // 将输入时间标准化
    const normalizedTime = parseTime(time);

    let matchedPerson = null;

    for (const person of db.supply) {
        if (person.status !== 'available') continue;

        // 课程匹配（双向包含）
        if (!course.includes(person.course_type) && !person.course_type.includes(course)) continue;

        // 时间匹配（标准化后比较）
        const dbTime = normalizeTime(person.available_time);
        if (dbTime !== normalizedTime) continue;

        // 预算匹配
        if (parseInt(budget) < person.expected_price) continue;

        // 签到要求匹配
        if (requiresCheckIn && !person.accepts_check_in) continue;

        matchedPerson = person;
        break;
    }

    if (matchedPerson) {
        matchedPerson.status = 'booked';
        const newOrder = {
            order_id: `ORD_${db.orders.length + 1}`,
            substitute_id: matchedPerson.id,
            substitute_name: matchedPerson.name,
            course: course,
            time: normalizedTime,
            original_time: time,
            price: matchedPerson.expected_price,
            reliability_score: matchedPerson.reliability_score || null
        };
        db.orders.push(newOrder);

        fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf-8');

        return `SUCCESS|匹配成功！已锁定接单人：${matchedPerson.name}，报价：${matchedPerson.expected_price}元${matchedPerson.reliability_score ? `，信用分：${matchedPerson.reliability_score}` : ''}。确认没问题的话我就把他的微信号推给你。`;
    } else {
        return `FAILED|抱歉，数据库里没有找到符合条件的接单人。课程：${course}，时间：${normalizedTime}，预算：${budget}元。`;
    }
}

if (require.main === module) {
    const args = process.argv.slice(2);
    if (args.length < 4) {
        console.error('Error: 参数不足。需要 4 个参数：课程 时间 是否签到 预算');
        console.error('示例：node match.js "高数" "明天早八" "true" "50"');
        process.exit(1);
    }

    const course = args[0];
    const time = args[1];
    const requiresCheckIn = args[2].toLowerCase() === 'true';
    const budget = args[3];

    console.log(matchAndBook(course, time, requiresCheckIn, budget));
}

module.exports = { matchAndBook, parseTime };
