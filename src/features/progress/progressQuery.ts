import { graphql } from '@/gql';

export const ProgressQuery = graphql(`
  query Progress {
    progress {
      days {
        date
        exerciseCount
      }
      learnedTopics {
        id
        name
      }
      fadingTopics {
        id
        name
      }
      gapTopics {
        id
        name
      }
    }
  }
`);
