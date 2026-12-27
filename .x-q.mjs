import postgres from "postgres"; const sql=postgres("postgres://postgres:postgres@127.0.0.1:5544/nd");
console.table(await sql`select ea.id,left(e.title,30) t,e.custom,e.mode,ea.status,ea.attempt_no no,ea.total_score s,ea.max_score m,u.email from exam_attempts ea join exams e on e.id=ea.exam_id join users u on u.id=ea.user_id order by ea.started_at desc limit 25`);
console.table(await sql`select s.id,s.name_bn,count(*)::int from questions q join subjects s on s.id=q.subject_id where q.status='active' and q.type='mcq_single' group by 1,2 order by 3 desc limit 6`);
await sql.end();
