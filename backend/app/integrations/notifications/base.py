from app.core.logging import logger

class NotificationProvider:
    @staticmethod
    def send_push(token: str, title: str, body: str):
        logger.info(f"[PUSH NOTIFICATION] -> Token: {token} | Title: {title} | Body: {body}")

    @staticmethod
    def send_email(to_email: str, subject: str, body: str):
        logger.info(f"[EMAIL NOTIFICATION] -> To: {to_email} | Subject: {subject}")

    @staticmethod
    def send_sms(phone: str, message: str):
        logger.info(f"[SMS NOTIFICATION] -> Phone: {phone} | Message: {message}")
