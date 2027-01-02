import { graphql } from '@/gql';

export const ShownExerciseFragment = graphql(`
  fragment ShownExercise on Exercise {
    id
    version
    shownAs
    question
    answer
    hint
    explanation
    docUrl
    isAnswered
    options {
      id
      text
      isCorrect
    }
    subtopic {
      id
      title
      topic {
        id
        name
      }
    }
  }
`);

export const QuizExercisesQuery = graphql(`
  query QuizExercises($id: ID!) {
    subtopic(id: $id) {
      id
      exercises {
        ...ShownExercise
      }
    }
  }
`);

export const RepeatExercisesQuery = graphql(`
  query RepeatExercises {
    today {
      exercises {
        ...ShownExercise
      }
    }
  }
`);

export const SubmitAttemptMutation = graphql(`
  mutation SubmitAttempt($exerciseId: ID!, $version: Int!, $response: AttemptResponse!) {
    submitAttempt(exerciseId: $exerciseId, version: $version, response: $response) {
      version
    }
  }
`);
