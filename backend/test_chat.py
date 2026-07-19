import httpx, asyncio
async def run():
    client = httpx.AsyncClient(timeout=300.0)
    res1 = await client.post('http://localhost:8000/chat/sessions?title=Test')
    session_id = res1.json()['id']
    res2 = await client.post(f'http://localhost:8000/chat/sessions/{session_id}/message', json={'text': 'Who are you?'})
    print("FINAL API RESPONSE:", res2.json())
asyncio.run(run())
