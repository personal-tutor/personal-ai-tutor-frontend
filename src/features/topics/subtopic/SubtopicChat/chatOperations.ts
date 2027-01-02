import { graphql } from '@/gql';

export const SubtopicMessagesQuery = graphql(`
  query SubtopicMessages($id: ID!, $after: String) {
    subtopic(id: $id) {
      id
      messages(after: $after) {
        edges {
          node {
            id
            role
            content
            isFromModelKnowledge
            source {
              id
              kind
              url
            }
          }
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  }
`);

export const UsageQuery = graphql(`
  query Usage {
    usage {
      isLimitReached
    }
  }
`);

export const AskQuestionMutation = graphql(`
  mutation AskQuestion($subtopicId: ID!, $text: String!) {
    askQuestion(subtopicId: $subtopicId, text: $text) {
      id
    }
  }
`);

export const SaveAnswerToSummaryMutation = graphql(`
  mutation SaveAnswerToSummary($messageId: ID!) {
    saveAnswerToSummary(messageId: $messageId) {
      id
      summary
    }
  }
`);

export const CreateExerciseFromAnswerMutation = graphql(`
  mutation CreateExerciseFromAnswer($messageId: ID!) {
    createExerciseFromAnswer(messageId: $messageId) {
      id
    }
  }
`);
