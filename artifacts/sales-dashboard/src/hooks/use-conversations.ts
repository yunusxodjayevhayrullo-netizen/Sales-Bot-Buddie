import { 
  useListConversations, 
  useGetConversation 
} from "@workspace/api-client-react";

export function useConversationsList(limit = 50, offset = 0) {
  return useListConversations({ limit, offset });
}

export function useConversationDetails(id: number | null) {
  return useGetConversation(id as number, {
    query: {
      enabled: id !== null,
    }
  });
}
