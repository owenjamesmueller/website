# Voice
ElevenLabs voice `rFhx8PVgXxOyaeAGq9fq` ("Daniel"), model `eleven_v4`, take 2 of 2 (generation esMNlQxIUHuMZLSPwVqW). Prompt:

[confident] Don't buy a graphics card this Black Friday. Here's what's a real deal, and what's fake. HYTE Y seventy. Wait for one-eighty. Strix B eight-fifty. Fifty off. Ryzen ninety-eight hundred X three D. Lowest in a year. Comment your budget. I'll build it next. Kraken Elite. Sixty off. Dominator RAM? Skip it. Corsair Shift. Forty off. And the R T X fifty-eighty? Twenty-one ninety-nine. Launch price? Nine ninety-nine. So whatever you do…

Natural rate ~133 wpm, so tempo stays 1.0. Pauses spliced in at the quietest 10 ms (all cuts below −90 dB, 8 ms fades) by tools/splice_voice.py:
+0.35 s before "Kraken", +0.35 s before "Corsair", +0.4 s before "And", +0.6 s before "Twenty-one" (GPU hero hold), +0.4 s before "So".
loudnorm −16 LUFS target (measures −17.4 LUFS), 48 kHz mono → assets/voice.wav. Word times → docs/words.json; retime with `python3 tools/retime.py`.
