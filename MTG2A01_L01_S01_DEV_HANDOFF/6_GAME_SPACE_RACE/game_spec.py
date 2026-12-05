"""6_GAME_SPACE_RACE/game_spec.py - the Space Race slide: its numbers, racers and VO lines.

Owned by the game developer. 1_SPEC/build_skill_MTG2A01_L01_S01.py calls game_slide(vo) and puts the result just
before the celebration screen. `vo(id, text)` registers a voice-over line and returns its id; keep every game id
starting with "vo_game_" (gen_vo_edge.py stores their word timings in 6_GAME_SPACE_RACE/vo_word_times.json).

Rules the builder enforces (it fails the build otherwise):
  - the race numbers are fresh: none of them appears anywhere earlier in the lesson, none repeats in the race;
  - no English (Latin) letters inside a VO line.
Convention (not checked): the VO speaks number words, the screen shows digits - no digits inside a VO line.
"""


def game_slide(vo):
    return {
        "id": "GAME", "phase": "practice", "eis": "symbolic", "type": "SPACE_RACE",
        "prompt_hi": "सही चिह्न चुनकर रास्ता खोलिए।",
        # (2026-12-05: no racer picker, so no «अपना साथी चुनिए।» line - the race starts after the intro)
        "audio": {
            "start": vo("vo_game_start", "आपको अपने साथी को अंतरिक्ष स्टेशन तक पहुँचाना है! सही चिह्न चुनकर रास्ता खोलिए।"),
            "finish": vo("vo_game_finish", "शाबाश! आपने अपने साथी को अंतरिक्ष स्टेशन तक पहुँचा दिया!"),
        },
        "data": {
            # each pair = one asteroid: [left number, right number]; the child picks < or >
            "blockers": [[92, 48], [36, 63], [75, 57], [24, 21], [83, 86]],
            # the child's racer (user 2026-12-05): Swiftee in a UFO - assets/sr/sp_ufo_swiftee.webp, one still image.
            # There is no picker any more: the UFO races in the middle lane.
            "player": {"id": "swiftee", "name": "स्विफ्टी"},
            # the other racers (art: assets/sr/sp_pod_blink_<id>.webp, 4 blink frames): the FIRST TWO race either side of
            # the UFO. «dragon» and «kawaii» (the user's 3D kawaii dino pod, rendered to 2D) are kept for later use.
            "creatures": [{"id": "dino", "name": "डिनो"}, {"id": "alien", "name": "एलियन"}, {"id": "dragon", "name": "ड्रैगन"},
                          {"id": "kawaii", "name": "क्यूट डिनो"}],
            "signal_name": "space_race_completed",
        },
    }
