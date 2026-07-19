# -*- mode: python ; coding: utf-8 -*-

block_cipher = None

a = Analysis(
    ['app/main.py'],
    pathex=[],
    binaries=[],
    datas=[
        ('app/core', 'app/core'),
        ('app/models', 'app/models'),
        ('app/repositories', 'app/repositories'),
        ('app/schemas', 'app/schemas'),
        ('app/services', 'app/services'),
        ('app/speech', 'app/speech'),
        ('app/memory', 'app/memory'),
        ('app/automation', 'app/automation'),
    ],
    hiddenimports=[
        'sqlalchemy.ext.declarative',
        'sqlite3',
        'loguru',
        'fastapi',
        'uvicorn',
        'pydantic',
        'faster_whisper',
        'kokoro',
        'soundfile',
        'numpy',
    ],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    win_no_prefer_redirects=False,
    win_private_assemblies=False,
    cipher=block_cipher,
    noarchive=False,
)

pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name='tara_assistant_backend',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=True,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)

coll = COLLECT(
    exe,
    a.binaries,
    a.zipfiles,
    a.datas,
    strip=False,
    upx=True,
    upx_exclude=[],
    name='tara_assistant_backend',
)
