import logging
import sys
from pythonjsonlogger import jsonlogger


def setup_logging(debug: bool = False, environment: str = "development") -> logging.Logger:
    logger = logging.getLogger("ai_assessment")
    logger.setLevel(logging.DEBUG if debug else logging.INFO)

    if logger.handlers:
        return logger

    handler = logging.StreamHandler(sys.stdout)
    if environment == "production":
        formatter = jsonlogger.JsonFormatter(
            "%(asctime)s %(name)s %(levelname)s %(message)s"
        )
    else:
        formatter = logging.Formatter(
            "%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
            datefmt="%H:%M:%S",
        )
    handler.setFormatter(formatter)
    logger.addHandler(handler)
    logger.propagate = False
    return logger


# Lazy init — avoids importing settings at module load time
def _get_logger() -> logging.Logger:
    try:
        from app.core.config import settings
        return setup_logging(settings.DEBUG, settings.ENVIRONMENT)
    except Exception:
        return setup_logging()


logger = _get_logger()
