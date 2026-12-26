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
  shop: {
    label: "product (দোকান)",
    sql: `CREATE TABLE product (id INTEGER PRIMARY KEY, name TEXT NOT NULL, category TEXT, price INTEGER, stock INTEGER);
INSERT INTO product VALUES
 (1,'খাতা','স্টেশনারি',60,120),(2,'কলম','স্টেশনারি',10,300),(3,'ক্যালকুলেটর','ইলেকট্রনিক্স',950,15),(4,'মাউস','ইলেকট্রনিক্স',450,40),
 (5,'কিবোর্ড','ইলেকট্রনিক্স',850,0),(6,'টি-শার্ট','পোশাক',350,75),(7,'ব্যাগ','পোশাক',1200,20),(8,'জ্যামিতি বক্স','স্টেশনারি',180,NULL);`,
  },
  enroll: {
    label: "student + subject + enroll",
    sql: `CREATE TABLE student (roll INTEGER PRIMARY KEY, name TEXT NOT NULL);
INSERT INTO student VALUES (501,'রাফি'),(502,'মিতু'),(503,'রহিম'),(504,'সাদিয়া');
CREATE TABLE subject (code INTEGER PRIMARY KEY, title TEXT NOT NULL);
INSERT INTO subject VALUES (101,'বাংলা'),(107,'ইংরেজি'),(174,'পদার্থবিজ্ঞান'),(275,'আইসিটি');
CREATE TABLE enroll (roll INTEGER REFERENCES student(roll), code INTEGER REFERENCES subject(code), marks INTEGER, PRIMARY KEY (roll, code));
INSERT INTO enroll VALUES (501,101,72),(501,275,88),(502,101,81),(502,107,79),(502,275,94),(503,174,65),(503,275,58);`,
  },
};
