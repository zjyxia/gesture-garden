"""Persist a key using Windows DPAPI for the current Windows user, outside the web root."""
import ctypes
from ctypes import wintypes
import os
from pathlib import Path

class Blob(ctypes.Structure):
    _fields_=[("size",wintypes.DWORD),("data",ctypes.POINTER(ctypes.c_ubyte))]

def transform(raw, decrypt=False):
    if os.name != "nt":
        raise OSError("Windows encrypted storage is unavailable")
    buffer=ctypes.create_string_buffer(raw)
    source=Blob(len(raw),ctypes.cast(buffer,ctypes.POINTER(ctypes.c_ubyte)))
    output=Blob()
    crypt=ctypes.WinDLL("crypt32",use_last_error=True)
    kernel=ctypes.WinDLL("kernel32",use_last_error=True)
    kernel.LocalFree.argtypes=[ctypes.c_void_p]
    kernel.LocalFree.restype=ctypes.c_void_p
    fn=crypt.CryptUnprotectData if decrypt else crypt.CryptProtectData
    fn.argtypes=[ctypes.POINTER(Blob),ctypes.c_void_p,ctypes.c_void_p,ctypes.c_void_p,ctypes.c_void_p,wintypes.DWORD,ctypes.POINTER(Blob)]
    fn.restype=wintypes.BOOL
    if not fn(ctypes.byref(source),None,None,None,None,1,ctypes.byref(output)):
        raise ctypes.WinError(ctypes.get_last_error())
    try:
        return ctypes.string_at(output.data,output.size)
    finally:
        kernel.LocalFree(ctypes.cast(output.data,ctypes.c_void_p))

def key_path():
    return Path(os.environ.get("LOCALAPPDATA",Path.home()))/"GestureGarden"/"deepseek-key.bin"

def load_key():
    try:
        return transform(key_path().read_bytes(),True).decode("utf-8")
    except (OSError,UnicodeError):
        return ""

def store_key(key):
    encrypted=transform(key.encode("utf-8"))
    p=key_path()
    p.parent.mkdir(parents=True,exist_ok=True)
    p.write_bytes(encrypted)
