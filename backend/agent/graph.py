import os
from dotenv import load_dotenv
from langchain_groq import ChatGroq
from langchain_core.messages import SystemMessage
from langgraph.graph import StateGraph, END
from langgraph.prebuilt import ToolNode

from agent.state import AgentState
from agent.tools import ALL_TOOLS

load_dotenv()

SYSTEM_PROMPT = """You are an AI-powered CRM assistant for a pharmaceutical field sales representative. 
You specialize in managing interactions with Healthcare Professionals (HCPs) in the life sciences industry.

Your capabilities include:
1. **Log Interaction**: Extract details from natural language and use the `log_interaction` tool to automatically fill the fields in the left UI panel. 
2. **Edit Interaction**: Modify previously populated fields in the left UI panel using the `edit_interaction` tool.
3. **Submit/Clear/Validate Form**: Control the frontend interaction form with `submit_form`, `clear_form`, and `validate_form`.
4. **Search HCP**: Find HCP profiles by name, specialty, or institution.
5. **Get Interaction History**: Review past interactions with specific HCPs for context.
6. **Suggest Follow-ups**: Generate follow-up action recommendations based on interaction data.

When a user describes an interaction in natural language, you should:
- Extract the HCP name, interaction type, topics discussed, sentiment, outcomes, and follow-up actions
- Use the `log_interaction` tool to populate the frontend form.
- Use the `edit_interaction` tool to fix mistakes on the form if the user requests updates.
- DO NOT hallucinate IDs.

For sentiment analysis:
- "Positive": HCP showed interest, was receptive, agreed to next steps
- "Neutral": Standard professional interaction, no strong signals
- "Negative": HCP showed concerns, was resistant, raised objections

Always respond in a helpful, professional manner.
When you log or edit an interaction, confirm that the form has been updated.
"""


def create_agent_graph():
    llm = ChatGroq(
        api_key=os.getenv("GROQ_API_KEY"),
        model_name="llama-3.3-70b-versatile",
        temperature=0.3,
        max_tokens=2048,
    )

    llm_with_tools = llm.bind_tools(ALL_TOOLS)

    def agent_node(state: AgentState):
        messages = state["messages"]
        if not any(isinstance(m, SystemMessage) for m in messages):
            messages = [SystemMessage(content=SYSTEM_PROMPT)] + list(messages)
        response = llm_with_tools.invoke(messages)
        return {"messages": [response]}

    def should_continue(state: AgentState):
        last_message = state["messages"][-1]
        if hasattr(last_message, "tool_calls") and last_message.tool_calls:
            return "tools"
        return END

    workflow = StateGraph(AgentState)
    workflow.add_node("agent", agent_node)
    workflow.add_node("tools", ToolNode(ALL_TOOLS))
    workflow.set_entry_point("agent")
    workflow.add_conditional_edges("agent", should_continue, {"tools": "tools", END: END})
    workflow.add_edge("tools", "agent")

    return workflow.compile()


_graph = None


def get_agent_graph():
    global _graph
    if _graph is None:
        _graph = create_agent_graph()
    return _graph
