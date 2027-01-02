import { mockCard, mockQuiz, type MockExerciseSet } from './mockExercise';

const checkpointer = mockQuiz('checkpointer-save', 'Для чого потрібен checkpointer у LangGraph?', [
  ['Зберігає state графа після кожного кроку', 'correct'],
  ['Перекладає промпти між різними LLM'],
  ['Візуалізує граф у вигляді діаграми'],
  ['Кешує HTTP-запити до зовнішніх API'],
]);

const resume = mockCard(
  'checkpointer-resume',
  'Як продовжити виконання графа після зупинки?',
  'Викликати граф ще раз з тим самим thread_id: checkpointer віддасть збережений state.',
);

export const seedExercises: MockExerciseSet[] = [
  {
    subtopic: { id: 'checkpointer', title: 'Checkpointer', topicName: 'LangGraph' },
    exercises: [checkpointer, resume],
  },
  {
    subtopic: { id: 'state', title: 'State і nodes', topicName: 'LangGraph' },
    exercises: [
      mockQuiz(
        'state-node',
        'Що повертає node у LangGraph?',
        [['Увесь state'], ['Часткове оновлення state', 'correct'], ['Нічого']],
        // Shows what the screen does with an old version.
        { changesElsewhere: true },
      ),
    ],
  },
  {
    subtopic: { id: 'edges', title: 'Edges', topicName: 'LangGraph' },
    exercises: [
      mockCard(
        'edges-conditional',
        'Що робить conditional edge?',
        'Обирає наступну node за state.',
        {
          // Shows what the screen does with a failed save.
          failsOnce: true,
          // And with a failed check for more exercises at the end of a repetition.
          failsDueCheck: true,
        },
      ),
    ],
  },
];
