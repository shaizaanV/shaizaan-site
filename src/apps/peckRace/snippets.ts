// Classic little programs to race through. Indentation after a newline is skipped for the player
// (and the chicken), so only the code itself is typed. Keep each one roughly 100-250 characters.

export type LanguageId = "python" | "javascript" | "cpp" | "java" | "bf";

export interface Snippet {
  title: string;
  code: string;
}

export const LANGUAGES: { id: LanguageId; label: string; snippets: Snippet[] }[] = [
  {
    id: "python",
    label: "Python",
    snippets: [
      {
        title: "FizzBuzz",
        code: `for n in range(1, 101):
    if n % 15 == 0:
        print("FizzBuzz")
    elif n % 3 == 0:
        print("Fizz")
    elif n % 5 == 0:
        print("Buzz")
    else:
        print(n)`,
      },
      {
        title: "Binary search",
        code: `def binary_search(items, target):
    lo, hi = 0, len(items) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if items[mid] == target:
            return mid
        if items[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`,
      },
      {
        title: "Reverse the words",
        code: `def reverse_words(sentence):
    return " ".join(reversed(sentence.split()))

print(reverse_words("peck the keys fast"))`,
      },
    ],
  },
  {
    id: "javascript",
    label: "JavaScript",
    snippets: [
      {
        title: "Factorial",
        code: `function factorial(n) {
  return n <= 1 ? 1 : n * factorial(n - 1);
}

console.log(factorial(10));`,
      },
      {
        title: "Debounce",
        code: `const debounce = (fn, ms) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
};`,
      },
      {
        title: "Palindrome check",
        code: `const isPalindrome = (s) => {
  const clean = s.toLowerCase().replace(/[^a-z]/g, "");
  return clean === [...clean].reverse().join("");
};`,
      },
    ],
  },
  {
    id: "cpp",
    label: "C++",
    snippets: [
      {
        title: "Sum to 100",
        code: `#include <iostream>

int main() {
  int sum = 0;
  for (int i = 1; i <= 100; i++) sum += i;
  std::cout << "Sum: " << sum << "\\n";
  return 0;
}`,
      },
      {
        title: "Bubble sort",
        code: `void bubbleSort(int a[], int n) {
  for (int i = 0; i < n - 1; i++)
    for (int j = 0; j < n - i - 1; j++)
      if (a[j] > a[j + 1]) std::swap(a[j], a[j + 1]);
}`,
      },
      {
        title: "Greatest common divisor",
        code: `int gcd(int a, int b) {
  while (b != 0) {
    int t = b;
    b = a % b;
    a = t;
  }
  return a;
}`,
      },
    ],
  },
  {
    id: "java",
    label: "Java",
    snippets: [
      {
        title: "Hello, chicken",
        code: `public class Hello {
  public static void main(String[] args) {
    System.out.println("Hello, chicken!");
  }
}`,
      },
      {
        title: "Largest number",
        code: `static int max(int[] nums) {
  int best = nums[0];
  for (int n : nums) {
    if (n > best) best = n;
  }
  return best;
}`,
      },
      {
        title: "Count the vowels",
        code: `static int vowels(String s) {
  int count = 0;
  for (char c : s.toLowerCase().toCharArray()) {
    if ("aeiou".indexOf(c) >= 0) count++;
  }
  return count;
}`,
      },
    ],
  },
  {
    id: "bf",
    label: "Brainf*ck",
    snippets: [
      {
        title: "Hello World!",
        code: `++++++++[>++++[>++>+++>+++>+<<<<-]>+>+>->>+[<]<-]>>.>---.+++++++..+++.>>.<-.<.+++.------.--------.>>+.>++.`,
      },
      {
        title: 'Say "Hi"',
        code: `++++++++[>+++++++++<-]>.>++++++++[<++++>-]<+.`,
      },
    ],
  },
];
