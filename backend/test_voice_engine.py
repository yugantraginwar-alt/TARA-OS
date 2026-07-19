import asyncio
import sys
import io

# Ensure the backend package is on the path
sys.path.append(r'C:/Users/Yugant/Desktop/TARA AI Assistant/backend')

from fastapi import UploadFile
from app.speech.engine import voice_engine

async def main():
    # Start a new voice session
    session_id = await voice_engine.start_session()
    print('Session ID:', session_id)

    # Initial status
    status = await voice_engine.get_status(session_id)
    print('Initial status:', status)

    # Create a dummy audio file for transcription
    import soundfile as sf
    import numpy as np
    wav_io = io.BytesIO()
    sf.write(wav_io, np.zeros(24000), 24000, format='WAV')
    wav_io.seek(0)
    dummy_file = UploadFile(filename='test.wav', file=wav_io)
    transcription = await voice_engine.transcribe(session_id, dummy_file)
    print('Transcription:', transcription)

    # Synthesize speech from text
    audio_url = await voice_engine.synthesize(session_id, 'Hello world')
    print('Audio URL:', audio_url)

    # Final status after operations
    final_status = await voice_engine.get_status(session_id)
    print('Final status:', final_status)

    # Stop the session
    await voice_engine.stop_session(session_id)
    print('Session stopped')

if __name__ == '__main__':
    asyncio.run(main())
