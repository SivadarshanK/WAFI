def print_results(results):
    if not results:
        print("No valid dates found.")
    for original, normalized in results:
        print(f"🕓 \"{original}\"  ➜  📅 {normalized}")