import { asSets } from "./set";

/* Question 12 of the model tests (../marks-sets.ts has the format): as the passage should stand, with the signs for the marking. Our own; server only. */
export const MODEL_MARKS = asSets([
  ["Grandfather's glasses", `"Where have you kept my glasses,^ Mina?" asked Grandfather. "They're on your nose,^ Grandfather," said Mina,- and she began to laugh. "Are they? Then why can't I see anything?" "Because you haven't cleaned them since Monday," she replied.`],
  ["Five tickets", `"Hurrah! We've got the tickets!/." cried Rony. "How many did you buy?" asked Tuhin. "I bought five," said Rony, "for you,+ me,+ Sajal,+ Bijoy and Anik." "What about your sister?" "She doesn't like cricket,^ Tuhin."`],
  ["The boy at the station", `"Excuse me,^ sir," said the boy. "Is this the train to Khulna?" "No,* it isn't," I said. "The Khulna train leaves at ten. Who are you going with?" "I'm alone,^ sir," he said,- and his eyes filled with tears.`],
  ["A good son", `"May I come in,^ madam?" asked Farhan. "Yes,* come in. Why weren't you here on Sunday?" "My mother was ill,^ madam," he said. "I cooked,+ washed and looked after her." "You're a good son," said Mrs Rahman.`],
  ["The nest", `"What a beautiful bird!" said Nadia. "Don't touch it,^ Nadia," said her uncle. "It's afraid of us. Can you see its nest?" "Yes,* I can," she whispered. "I see three eggs in it."`],
  ["As I love salt", `The old king called his daughters and asked, "How much do you love me?" "More than gold,^ Father," said Tara. Mukta said, "I love you as I love salt." "What do you mean?" cried the king. "You'll know it one day,^ Father," she replied. "It won't take long."`],
  ["The lost book", `"Have you finished your homework,^ Samin?" asked his mother. "No,* I haven't," he said. "I've lost my book." "Where did you see it last?" "It was in Rafi's bag on Thursday," said Samin. "Then go to Rafi's house now," she told him.`],
  ["Over the Bay", `"Good morning,^ friends," said the captain. "We're flying over the Bay of Bengal." "Is it raining in Chattogram?" asked an old man. "Yes,* it is," said the captain, "but don't worry. We'll land safely in ten minutes."`],
  ["A phone in the pond", `"Alas! My phone's in the pond!/." cried Jihan. "Can you swim,^ Jihan?" asked Emon. "No,* I can't." "Then wait here," said Emon. He took off his shirt,+ shoes and watch. Then he jumped into the water. "I've got it!" he shouted.`],
  ["A poem for the magazine", `"Who wrote this poem?" asked the teacher. "I did,^ sir," said Mahi. "When did you write it?" "I wrote it on Friday night when I couldn't sleep." "It's wonderful," said the teacher. "Yes,* let's print it in our magazine,^ Mahi."`],
]);
