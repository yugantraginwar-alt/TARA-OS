import asyncio, json, io
import httpx

async def main():
    async with httpx.AsyncClient() as client:
        # Health
        r = await client.get('http://localhost:8000/health')
        print('Health:', r.status_code, r.text)
        # Create chat session
        r = await client.post('http://localhost:8000/chat/sessions', params={'title': 'test'})
        print('Create chat session:', r.status_code, r.text)
        sess = r.json()
        chat_id = sess['id']
        # Send chat message
        r = await client.post(f'http://localhost:8000/chat/sessions/{chat_id}/message', json={'text': 'Hello TARA'})
        print('Chat message:', r.status_code, r.text)
        # Start voice session
        r = await client.post('http://localhost:8000/voice/start')
        print('Voice start:', r.status_code, r.text)
        vs = r.json()
        voice_id = vs['session_id']
        # Transcribe dummy audio (empty bytes file)
        files = {'file': ('test.wav', io.BytesIO(b'fake'))}
        r = await client.post(f'http://localhost:8000/voice/{voice_id}/transcribe', files=files)
        print('Transcribe:', r.status_code, r.text)
        # Speak
        r = await client.post(f'http://localhost:8000/voice/{voice_id}/speak', json={'text': 'Hello world'})
        print('Speak:', r.status_code, r.text)
        # Stop voice session
        r = await client.post(f'http://localhost:8000/voice/stop', json={'session_id': voice_id})
        print('Voice stop:', r.status_code, r.text)

if __name__ == '__main__':
    asyncio.run(main())
