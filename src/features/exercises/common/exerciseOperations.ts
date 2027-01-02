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
    isSaved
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
      isCorrect
      version
    }
  }
`);

export const ToggleExerciseSavedMutation = graphql(`
  mutation ToggleExerciseSaved($id: ID!) {
    toggleExerciseSaved(id: $id) {
      id
      isSaved
    }
  }
`);

export const UpdateExerciseMutation = graphql(`
  mutation UpdateExercise($id: ID!, $version: Int!, $input: UpdateExerciseInput!) {
    updateExercise(id: $id, version: $version, input: $input) {
      ...ShownExercise
    }
  }
`);

export const DeleteExerciseMutation = graphql(`
  mutation DeleteExercise($id: ID!, $version: Int!) {
    deleteExercise(id: $id, version: $version)
  }
`);

export const RegenerateExerciseMutation = graphql(`
  mutation RegenerateExercise($id: ID!, $version: Int!) {
    regenerateExercise(id: $id, version: $version) {
      ...ShownExercise
    }
  }
`);
