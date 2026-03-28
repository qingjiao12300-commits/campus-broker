import json
import sys
import os

def match_and_book(course, time, requires_check_in, budget):
    db_path = os.path.join(os.path.dirname(__file__), 'database.json')

    try:
        with open(db_path, 'r', encoding='utf-8') as f:
            db = json.load(f)
    except FileNotFoundError:
        return "系统错误：找不到数据库文件。"

    matched_person = None

    for person in db['supply']:
        if person['status'] == 'available' \
           and (course in person['course_type'] or person['course_type'] in course) \
           and person['available_time'] == time \
           and int(budget) >= person['expected_price']:

            if requires_check_in and not person['accepts_check_in']:
                continue

            matched_person = person
            break

    if matched_person:
        matched_person['status'] = 'booked'
        new_order = {
            "order_id": f"ORD_{len(db['orders']) + 1}",
            "substitute_id": matched_person['id'],
            "course": course,
            "time": time,
            "price": matched_person['expected_price']
        }
        db['orders'].append(new_order)

        with open(db_path, 'w', encoding='utf-8') as f:
            json.dump(db, f, ensure_ascii=False, indent=2)

        return f"SUCCESS|匹配成功！已锁定接单人：{matched_person['name']}，成本：{matched_person['expected_price']}元。"
    else:
        return "FAILED|抱歉，当前时间段没有符合要求且在预算内的接单人。"

if __name__ == "__main__":
    if len(sys.argv) < 5:
        print("Error: 参数不足。")
        sys.exit(1)

    course = sys.argv[1]
    time = sys.argv[2]
    requires_check_in = sys.argv[3].lower() == 'true'
    budget = sys.argv[4]

    print(match_and_book(course, time, requires_check_in, budget))
