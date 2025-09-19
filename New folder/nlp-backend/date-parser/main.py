from date_extractor import extract_and_normalize_dates
from utils import print_results

def run_cli():
    print("📅 Date Extractor — Enter a sentence (type 'exit' to quit):\n")
    while True:
        text = input("You: ")
        if text.lower() in ["exit", "quit"]:
            break
        results = extract_and_normalize_dates(text)
        print_results(results)
        print()

if __name__ == "__main__":
    run_cli()