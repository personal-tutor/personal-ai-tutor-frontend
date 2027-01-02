import { graphql } from '@/gql';

// `topics` only tells "no topics yet" apart from "nothing to do today".
export const TodayQuery = graphql(`
  query Today {
    today {
      exercises {
        id
      }
      nextSubtopic {
        id
        title
        topic {
          id
          name
        }
      }
    }
    topics(first: 1) {
      totalCount
    }
  }
`);
