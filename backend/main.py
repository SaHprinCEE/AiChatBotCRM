from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from database import init_db, AsyncSessionLocal
from routes import hcps, interactions, agent
import crud
import time


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("[startup] Initializing database...")
    await init_db()

    async with AsyncSessionLocal() as db:
        await crud.seed_data(db)
    print("[startup] Ready.")

    yield
    print("[shutdown] Bye.")


app = FastAPI(
    title="AI-First CRM - HCP Module",
    description="CRM system for managing Healthcare Professional interactions with LangGraph agent",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS must be first to handle preflights correctly
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

@app.middleware("http")
async def log_requests(request: Request, call_next):
    start_time = time.time()
    response = await call_next(request)
    process_time = (time.time() - start_time) * 1000
    print(f"[{request.method}] {request.url.path} - {response.status_code} ({process_time:.2f}ms)")
    return response

app.include_router(hcps.router)
app.include_router(interactions.router)
app.include_router(agent.router)


@app.get("/")
async def root():
    return {
        "status": "running",
        "app": "AI-First CRM - HCP Module",
        "version": "1.0.0",
        "endpoints": {
            "hcps": "/api/hcps",
            "interactions": "/api/interactions",
            "agent_chat": "/api/agent/chat",
            "agent_tools": "/api/agent/tools",
        }
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
