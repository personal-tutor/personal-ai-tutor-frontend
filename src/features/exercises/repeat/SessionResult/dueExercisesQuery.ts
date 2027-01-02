import { graphql } from '@/gql';

// Not the query of the session: its last answer still has the exercises that are done now.
export const DueExercisesQuery = graphql(`
  query DueExercises {
    today {
      exercises {
        id
      }
    }
  }
`);
