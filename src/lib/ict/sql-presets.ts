/* Starting databases for the SQL lab (SQLite in the browser). */
export const SQL_PRESETS: Record<string, { label: string; sql: string }> = {
  empty: { label: "খালি ডেটাবেজ", sql: "" },
  students: {
    label: "student (শিক্ষার্থী)",
    sql: `CREATE TABLE student (roll INTEGER PRIMARY KEY, name TEXT NOT NULL, section TEXT, marks INTEGER);
INSERT INTO student VALUES
 (101,'রাফি','A',85),(102,'মিতু','B',92),(103,'রহিম','A',67),(104,'সাদিয়া','B',78),
 (105,'তানভীর','A',45),(106,'রুমানা','C',88),(107,'জাহিদ','C',59),(108,'নুসরাত','B',73);`,
  },
  school: {
    label: "student + department",
    sql: `CREATE TABLE department (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
INSERT INTO department VALUES (1,'বিজ্ঞান'),(2,'মানবিক'),(3,'ব্যবসায় শিক্ষা');
CREATE TABLE student (roll INTEGER PRIMARY KEY, name TEXT NOT NULL, dept_id INTEGER REFERENCES department(id), marks INTEGER);
INSERT INTO student VALUES (101,'রাফি',1,85),(102,'মিতু',1,92),(103,'রহিম',2,67),(104,'সাদিয়া',3,78),(105,'তানভীর',2,45);`,
  },
};
