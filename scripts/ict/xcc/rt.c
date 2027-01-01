// What HSC textbooks use and the library lacks. Made into an object once, when the compiler starts.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <ctype.h>
#include <math.h>

// Every print reaches the page at once, so nothing is lost when the program stops half way.
__attribute__((constructor)) void nd_rt_init(void) { setvbuf(stdout, NULL, _IONBF, 0); }

// The library's own counts an empty text as a failure and then leaves the line end out.
int fputs(const char *s, FILE *fp) {
  size_t n = strlen(s);
  return n == 0 || fwrite(s, 1, n, fp) == n ? 0 : EOF;
}
int puts(const char *s) { return fputs(s, stdout) < 0 ? EOF : putchar('\n') < 0 ? EOF : 0; }

char *gets(char *s) {
  int c, n = 0;
  while ((c = getchar()) != EOF && c != '\n') s[n++] = c;
  if (c == EOF && n == 0) return NULL;
  s[n] = 0;
  return s;
}
char *strrev(char *s) {
  int i = 0, j = (int)strlen(s) - 1;
  while (i < j) { char t = s[i]; s[i++] = s[j]; s[j--] = t; }
  return s;
}
char *strupr(char *s) { char *p; for (p = s; *p; p++) *p = toupper(*p); return s; }
char *strlwr(char *s) { char *p; for (p = s; *p; p++) *p = tolower(*p); return s; }
int stricmp(const char *a, const char *b) {
  while (*a && tolower(*a) == tolower(*b)) { a++; b++; }
  return tolower(*a) - tolower(*b);
}
int strcmpi(const char *a, const char *b) { return stricmp(a, b); }
int getch(void) { return getchar(); }
int getche(void) { return getchar(); }
void clrscr(void) {}
int system(const char *cmd) { (void)cmd; return 0; }
