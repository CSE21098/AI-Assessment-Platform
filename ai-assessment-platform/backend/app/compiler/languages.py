from enum import IntEnum
from dataclasses import dataclass


class Judge0Language(IntEnum):
    python = 71       # Python 3.8
    cpp = 54          # C++ (GCC 9.2.0)
    java = 62         # Java (OpenJDK 13)
    javascript = 63   # Node.js 12


@dataclass(frozen=True)
class LanguageConfig:
    judge0_id: int
    display_name: str
    file_extension: str
    timeout_seconds: int
    memory_limit_kb: int


LANGUAGE_CONFIGS: dict[str, LanguageConfig] = {
    "python": LanguageConfig(
        judge0_id=Judge0Language.python,
        display_name="Python 3",
        file_extension=".py",
        timeout_seconds=10,
        memory_limit_kb=131072,  # 128 MB
    ),
    "cpp": LanguageConfig(
        judge0_id=Judge0Language.cpp,
        display_name="C++ (GCC)",
        file_extension=".cpp",
        timeout_seconds=10,
        memory_limit_kb=131072,
    ),
    "java": LanguageConfig(
        judge0_id=Judge0Language.java,
        display_name="Java",
        file_extension=".java",
        timeout_seconds=15,
        memory_limit_kb=262144,  # 256 MB
    ),
    "javascript": LanguageConfig(
        judge0_id=Judge0Language.javascript,
        display_name="JavaScript (Node.js)",
        file_extension=".js",
        timeout_seconds=10,
        memory_limit_kb=131072,
    ),
}


def get_language_config(language: str) -> LanguageConfig:
    config = LANGUAGE_CONFIGS.get(language.lower())
    if not config:
        raise ValueError(f"Unsupported language: {language}. Supported: {list(LANGUAGE_CONFIGS.keys())}")
    return config
