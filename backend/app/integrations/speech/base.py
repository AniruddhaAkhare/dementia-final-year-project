from typing import Optional

class SpeechProvider:
    @staticmethod
    def speech_to_text(audio_bytes: bytes, language: str = "en") -> str:
        return "Voice transcript placeholder: How do I read my dementia prediction report?"

    @staticmethod
    def text_to_speech(text: str, language: str = "en") -> str:
        return "/api/v1/documents/file?path=audio_sample.mp3"
