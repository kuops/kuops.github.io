#include <stdio.h>

unsigned long long timestamp = 0x123456789ABCDEF0;
unsigned int distance = 0x12345678;
int balance = -2;
unsigned short year = 0x1234;
unsigned char level = 0x12;
void *pointer = 0;

int main(void) {
    pointer = &distance;
    printf("timestamp     %p\n", (void *)&timestamp);
    printf("distance      %p\n", (void *)&distance);
    printf("balance       %p\n", (void *)&balance);
    printf("year          %p\n", (void *)&year);
    printf("level         %p\n", (void *)&level);
    printf("pointer       %p\n", &pointer);
    printf("pointer holds %p\n", pointer);
    printf("press Enter to exit\n");
    getchar();
    return 0;
}
