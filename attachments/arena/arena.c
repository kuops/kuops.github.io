#include <stdio.h>

#define MONSTER_COUNT 3

struct Player {
    int hp;
    int max_hp;
    int gold;
    int score;
};

struct Monster {
    const char *name;
    int hp;
    int damage;
};

struct Player player = { 100, 100, 0, 0 };

struct Monster monsters[MONSTER_COUNT] = {
    { "Rat", 30, 5 },
    { "Wolf", 60, 10 },
    { "Ogre", 120, 20 },
};

int current = 0;

void show_status(void) {
    struct Monster *enemy = &monsters[current];
    printf("\n");
    printf("HP %d/%d   Gold %d   Score %d\n", player.hp, player.max_hp, player.gold, player.score);
    printf("Enemy: %s, HP %d\n", enemy->name, enemy->hp);
    printf("[a]ttack   [h]eal 20g   [q]uit\n");
    printf("> ");
}

void heal(void) {
    if (player.gold < 20) {
        printf("Not enough gold.\n");
        return;
    }
    player.gold -= 20;
    player.hp += 30;
    if (player.hp > player.max_hp) {
        player.hp = player.max_hp;
    }
    printf("You drink a potion and recover 30 HP.\n");
}

void attack(void) {
    struct Monster *enemy = &monsters[current];
    enemy->hp -= 25;
    printf("You hit the %s for 25.\n", enemy->name);
    if (enemy->hp <= 0) {
        player.gold += 10;
        player.score += 100;
        printf("The %s dies. You loot 10 gold and gain 100 score.\n", enemy->name);
        current++;
        return;
    }
    player.hp -= enemy->damage;
    printf("The %s hits you for %d.\n", enemy->name, enemy->damage);
}

int main(void) {
    int running = 1;
    printf("Welcome to the arena. Three enemies are waiting.\n");
    while (running) {
        show_status();
        int command = getchar();
        if (command != '\n' && command != EOF) {
            while (getchar() != '\n') {
            }
        }
        if (command == EOF || command == 'q') {
            running = 0;
        } else if (command == 'a') {
            attack();
            if (current >= MONSTER_COUNT || player.hp <= 0) {
                running = 0;
            }
        } else if (command == 'h') {
            heal();
        } else {
            printf("Unknown command.\n");
        }
    }
    printf("\n");
    if (player.hp <= 0) {
        printf("You die. Final score: %d\n", player.score);
    } else if (current >= MONSTER_COUNT) {
        printf("You clear the arena. Final score: %d\n", player.score);
    } else {
        printf("You leave the arena. Final score: %d\n", player.score);
    }
    return 0;
}
