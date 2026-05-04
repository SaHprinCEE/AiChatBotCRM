from fastapi import APIRouter, HTTPException
from langchain_core.messages import AIMessage, ToolMessage
from schemas import ChatMessage, ChatResponse
from agent.graph import get_agent_graph
import json
import traceback

router = APIRouter(prefix="/api/agent", tags=["AI Agent"])

# in-memory conversation store (keyed by session id)
conversation_store: dict[str, list] = {}


@router.post("/chat", response_model=ChatResponse)
async def chat_with_agent(chat: ChatMessage):
    try:
        graph = get_agent_graph()

        conv_id = chat.conversation_id or "default"
        if conv_id not in conversation_store:
            conversation_store[conv_id] = []

        from langchain_core.messages import HumanMessage
        conversation_store[conv_id].append(HumanMessage(content=chat.message))

        result = graph.invoke({"messages": conversation_store[conv_id]})

        messages = result["messages"]
        tool_calls_made = []
        interaction_data = None
        suggestions = []

        for msg in messages:
            if hasattr(msg, "tool_calls") and msg.tool_calls:
                for tc in msg.tool_calls:
                    tool_calls_made.append({
                        "tool": tc["name"],
                        "args": tc["args"],
                    })

            if isinstance(msg, ToolMessage):
                try:
                    tool_result = json.loads(msg.content)
                    if isinstance(tool_result, dict):
                        if "interaction_id" in tool_result and "hcp_name" in tool_result:
                            interaction_data = tool_result
                        if "suggestions" in tool_result:
                            suggestions = tool_result["suggestions"]
                except (json.JSONDecodeError, TypeError):
                    pass

        final_response = ""
        for msg in reversed(messages):
            if isinstance(msg, AIMessage) and msg.content:
                final_response = msg.content
                break

        conversation_store[conv_id] = list(messages)

        return ChatResponse(
            response=final_response,
            tool_calls=tool_calls_made,
            interaction_data=interaction_data,
            suggestions=suggestions,
        )

    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Agent error: {str(e)}")


@router.delete("/chat/{conversation_id}")
async def clear_conversation(conversation_id: str):
    if conversation_id in conversation_store:
        del conversation_store[conversation_id]
    return {"message": "Conversation cleared"}


@router.get("/tools")
async def list_tools():
    from agent.tools import ALL_TOOLS
    return {
        "tools": [{"name": t.name, "description": t.description} for t in ALL_TOOLS]
    }
