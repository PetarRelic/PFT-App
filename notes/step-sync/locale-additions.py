"""Adds the step sync texts (docs/specs/step-sync.md) to en.json and sr-Latn.json without touching other keys.

Usage: python3 locale-additions.py <path to web/src/i18n/locales>
"""
import json
import sys
from pathlib import Path

EN = {
    "stepSync": {
        "card": {
            "title": "Step sync",
            "intro": "Log your steps from iPhone Health every night, automatically.",
            "create": "Create step sync key",
            "lastSyncNever": "Last sync: never",
            "lastSyncToday": "Last sync: today, {{time}}",
            "lastSyncYesterday": "Last sync: yesterday, {{time}}",
            "lastSyncDate": "Last sync: {{date}}, {{time}}",
            "guide": "Set up on iPhone",
            "newKey": "Create a new key",
            "newKeyConfirm": "The old key stops working. Your shortcut needs the new one.",
            "newKeyYes": "Yes, make a new key",
            "revoke": "Revoke",
            "revokeConfirm": "Revoke the key? Your shortcut stops sending steps.",
            "revokeYes": "Yes, revoke"
        },
        "dialog": {
            "title": "Your step sync key",
            "body": "Save it in your shortcut now. For your safety we can't show it again.",
            "copy": "Copy",
            "copied": "Copied",
            "openGuide": "Open the setup guide",
            "done": "Done"
        },
        "guide": {
            "title": "Step sync on iPhone",
            "intro": "Your iPhone can send the day's steps to the app every night by itself, with Apple's free Shortcuts app. Setting it up takes about 5 minutes and is done once.",
            "back": "Back to the app",
            "addressLabel": "Address",
            "headerLabel": "Header name",
            "copyAddress": "Copy address",
            "copyHeader": "Copy header name",
            "stepsTitle": "Set it up",
            "steps": {
                "key": "In this app open Profile, Step sync, tap \"Create step sync key\" and then \"Copy\".",
                "shortcut": "Open the Shortcuts app, tap + and name the new shortcut \"PFT steps\".",
                "find": "Add the action \"Find Health Samples\": Type Steps, Start Date is today, Group By Day, so the total matches the Health app.",
                "sum": "Add \"Calculate Statistics\": Sum of Health Samples.",
                "send": "Add \"Get Contents of URL\" with the address below. Show More: Method POST; add a header named Authorization with the value Bearer, a space and your key; Request Body JSON with a Number field named steps whose value is Statistics.",
                "test": "Tap ▶ to try it and allow Health access when asked. The answer shows the date and your steps; in this app, Progress, Log shows them for today.",
                "automation": "Open the Automation tab, tap +, choose Time of Day, set 23:00 and Daily, choose Run Immediately, turn off Notify When Run, and pick \"PFT steps\"."
            },
            "backupTitle": "Optional: morning backup",
            "backupBody": "Health can't be read while the iPhone is locked, so on some nights the 23:00 run fails, and steps after 23:00 are missed. A morning run sends yesterday's final total: duplicate the shortcut as \"PFT steps yesterday\", in Find Health Samples set Start Date to yesterday, add a Text field named date with yesterday's date formatted yyyy-MM-dd (Adjust Date, then Format Date), and run it with the automation Alarm, Is Stopped, or at 07:00.",
            "troubleTitle": "If it does not work",
            "trouble": {
                "key": "\"This step sync key no longer works\": make a new key in Profile and paste it into the header again.",
                "slow": "The first sync after a quiet night can take up to a minute while the server wakes up. Leave the shortcut's waiting time as it is.",
                "health": "No steps arrive: check that Shortcuts may read Steps in Settings, Health, Data Access & Devices."
            }
        }
    },
    "privacy": {
        "stepSync": {
            "title": "Step sync from iPhone",
            "body": "If you set up step sync, your iPhone's Shortcuts app sends one number a day, your step count, to the app with your private key. Nothing else from Apple Health is read or sent. You can revoke the key in Profile at any time."
        }
    }
}

SR = {
    "stepSync": {
        "card": {
            "title": "Sinhronizacija koraka",
            "intro": "Upisuj korake iz iPhone aplikacije Zdravlje svake večeri, automatski.",
            "create": "Napravi ključ za korake",
            "lastSyncNever": "Poslednja sinhronizacija: nikad",
            "lastSyncToday": "Poslednja sinhronizacija: danas, {{time}}",
            "lastSyncYesterday": "Poslednja sinhronizacija: juče, {{time}}",
            "lastSyncDate": "Poslednja sinhronizacija: {{date}}, {{time}}",
            "guide": "Podešavanje na iPhone-u",
            "newKey": "Napravi novi ključ",
            "newKeyConfirm": "Stari ključ prestaje da radi. Prečici treba novi ključ.",
            "newKeyYes": "Da, napravi novi ključ",
            "revoke": "Opozovi",
            "revokeConfirm": "Opozvati ključ? Prečica više neće slati korake.",
            "revokeYes": "Da, opozovi"
        },
        "dialog": {
            "title": "Tvoj ključ za korake",
            "body": "Sačuvaj ga odmah u prečici. Radi tvoje bezbednosti ne možemo ga ponovo prikazati.",
            "copy": "Kopiraj",
            "copied": "Kopirano",
            "openGuide": "Otvori uputstvo",
            "done": "Gotovo"
        },
        "guide": {
            "title": "Sinhronizacija koraka na iPhone-u",
            "intro": "Tvoj iPhone može sam da šalje dnevne korake aplikaciji svake večeri, pomoću Apple-ove besplatne aplikacije Shortcuts (Prečice). Podešavanje traje oko 5 minuta i radi se jednom.",
            "back": "Nazad u aplikaciju",
            "addressLabel": "Adresa",
            "headerLabel": "Naziv zaglavlja",
            "copyAddress": "Kopiraj adresu",
            "copyHeader": "Kopiraj naziv zaglavlja",
            "stepsTitle": "Podešavanje",
            "steps": {
                "key": "U ovoj aplikaciji otvori Profil, Sinhronizacija koraka, dodirni \"Napravi ključ za korake\", pa \"Kopiraj\".",
                "shortcut": "Otvori aplikaciju Shortcuts, dodirni + i nazovi novu prečicu \"PFT steps\".",
                "find": "Dodaj akciju \"Find Health Samples\": Type Steps, Start Date is today, Group By Day, da bi zbir bio isti kao u aplikaciji Zdravlje.",
                "sum": "Dodaj \"Calculate Statistics\": Sum od Health Samples.",
                "send": "Dodaj \"Get Contents of URL\" sa adresom ispod. Show More: Method POST; dodaj zaglavlje (header) Authorization sa vrednošću Bearer, razmak i tvoj ključ; Request Body JSON sa poljem tipa Number po imenu steps, čija je vrednost Statistics.",
                "test": "Dodirni ▶ da probaš i dozvoli pristup Zdravlju kad te pita. Odgovor prikazuje datum i tvoje korake; u ovoj aplikaciji ih vidiš za danas u Napredak, Upiši.",
                "automation": "Otvori karticu Automation, dodirni +, izaberi Time of Day, podesi 23:00 i Daily, izaberi Run Immediately, isključi Notify When Run i izaberi \"PFT steps\"."
            },
            "backupTitle": "Opciono: jutarnja rezerva",
            "backupBody": "Zdravlje ne može da se čita dok je iPhone zaključan, pa ponekad pokretanje u 23:00 ne uspe, a koraci posle 23:00 se ne računaju. Jutarnje pokretanje šalje konačan zbir za juče: dupliraj prečicu kao \"PFT steps yesterday\", u Find Health Samples podesi Start Date na juče, dodaj tekstualno polje date sa jučerašnjim datumom u formatu yyyy-MM-dd (Adjust Date, pa Format Date) i pokreći je automatizacijom Alarm, Is Stopped ili u 07:00.",
            "troubleTitle": "Ako ne radi",
            "trouble": {
                "key": "\"This step sync key no longer works\": napravi novi ključ u Profilu i ponovo ga nalepi u zaglavlje.",
                "slow": "Prva sinhronizacija posle mirne noći može da traje do jednog minuta dok se server budi. Ne menjaj vreme čekanja u prečici.",
                "health": "Koraci ne stižu: proveri da Shortcuts sme da čita korake u Settings, Health, Data Access & Devices."
            }
        }
    },
    "privacy": {
        "stepSync": {
            "title": "Sinhronizacija koraka sa iPhone-a",
            "body": "Ako podesiš sinhronizaciju koraka, aplikacija Shortcuts na tvom iPhone-u šalje jedan broj dnevno, broj koraka, aplikaciji sa tvojim privatnim ključem. Ništa drugo iz aplikacije Zdravlje se ne čita niti šalje. Ključ možeš opozvati u Profilu kad god želiš."
        }
    }
}


def merge(target, additions):
    for key, value in additions.items():
        if isinstance(value, dict):
            merge(target.setdefault(key, {}), value)
        else:
            target[key] = value


def add(path, additions):
    messages = json.loads(path.read_text(encoding="utf-8"))
    merge(messages, additions)
    path.write_text(json.dumps(messages, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    add(folder / "en.json", EN)
    add(folder / "sr-Latn.json", SR)
