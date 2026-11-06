"""Validate manually supplied release numbers without evaluating shell text."""
import os
import re
import sys


def validate(version, number):
    if not re.fullmatch(r"\d{1,4}\.\d{1,4}\.\d{1,4}", version):
        raise ValueError("La versione deve contenere tre numeri, per esempio 1.20.11.")
    if not re.fullmatch(r"[1-9][0-9]{0,3}", number):
        raise ValueError("Il numero compilazione deve essere un intero tra 1 e 9999.")
    return version, number


if __name__ == "__main__":
    validate(os.environ["IOS_VERSION"], os.environ["IOS_BUILD_NUMBER"])
    print("Versione e numero compilazione validi.")