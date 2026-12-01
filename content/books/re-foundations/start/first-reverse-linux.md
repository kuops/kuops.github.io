---
title: "Linux 断点调试"
description: "用 GDB 让一个自己编的小游戏停下来，看它记着的数，改掉，再接着跑。"
order: 3
---

这一章在 Linux 上做第一次断点调试：让一个程序在半路上停下来，看它记着的数，改掉，再让它接着跑。用的工具是 GDB，和第 1 章一样，不写汇编。

拿来练的是一个你自己编出来的小游戏。它有三个怪物排队等你，照规矩打是打不赢的。读完这一章，你不靠任何秘籍就能把它打赢。

## 调试器、断点和调试信息

第 1 章的 Cheat Engine 是从外面连上一个正在运行的程序，往它的内存里看。这一章换一种做法，让程序在一个调试器（debugger）里跑。调试器管着程序，能启动它，让它停在指定的地方，看它，改它，再让它接着跑。Linux 上最常用的调试器是 GDB。

让它停下来的记号叫断点（breakpoint）。断点可以打在一个函数上，也可以打在源码的某一行上。程序跑到那里就停住。它没有退出，只是在等你的下一句话。你说继续，它从停住的地方接着跑。

还有一样东西叫调试信息（debug symbols）。编译器平时只把指令和数据写进可执行文件，变量是什么类型、哪一行源码对应哪一段指令，这些不留。编译的时候加上 `-g`，它才把这些一并存进去。GDB 能按名字看变量，能把停住的地方显示成源码，靠的都是调试信息。==按名字看变量，靠的是编译时留下的调试信息==。

## 最小实验：停下来，改掉分数

靶场是一个回合制的小游戏，是专门为这本书写的。它只用得到标准输入输出，源码如下：

```c file=arena.c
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
```

源码分五块：

| 位置                       | 干什么                                                                                   |
| -------------------------- | ---------------------------------------------------------------------------------------- |
| 开头的两个结构体和三个变量 | `player` 是玩家，记着血量、金币和分数。`monsters` 是三个怪。`current` 是当前这个怪的编号 |
| `show_status`              | 画一帧状态                                                                               |
| `heal`                     | 喝药                                                                                     |
| `attack`                   | 攻击。怪死了，加分                                                                       |
| `main`                     | 循环：画状态，读一个命令，照命令做                                                       |

规则不复杂。每一回合程序先画一遍状态，再等你下命令。`a` 是攻击，每刀 25 点。`h` 是喝药，花 20 金币，回 30 点血。`q` 是退出。打死一个怪，得 10 金币、100 分。三个怪依次是老鼠、狼、食人魔。你有 100 点血，而把三个怪都打死，自己要掉 105 点。

<!--steps-->

1. **编译靶场**

   把 `arena.c` 放进一个单独的目录，在那里编译：

   ```console
   gcc -g -O0 arena.c -o arena
   ```

   `-g` 把调试信息存进去。`-O0` 让编译器不优化，后面的章节都这么编。

2. **先按规矩打一局**

   ```console
   ./arena
   ```

   每次都按 `a`。打到食人魔，你会死：

   ```text gen=arena/arena.c@gcc-x64-debug file=arena.txt
   You hit the Ogre for 25.
   The Ogre hits you for 20.

   You die. Final score: 200
   ```

3. **在 GDB 里启动它**

   ```console
   gdb -q ./arena
   ```

   ```text gen=arena/arena.c@gcc-x64-debug file=gdb.txt
   Reading symbols from ./arena...
   (gdb)
   ```

   `-q` 是让它别打印开头那一大段版本和版权信息。`(gdb)` 是它的提示符，游戏的命令在这里敲不进去，只能敲 GDB 的命令。`Reading symbols` 这一句说的是它在读调试信息。

4. **下一个断点**

   ```console
   break show_status
   ```

   ```text gen=arena/arena.c@gcc-x64-debug file=gdb.txt
   Breakpoint 1 at 0x…: file arena.c, line 29.
   ```

   `show_status` 是每一回合画状态的那个函数。这一句的意思是：一号断点，在 `arena.c` 的第 29 行，也就是这个函数的第一句。前面的 `0x…` 是那一行在内存里的地址。它和编译器、系统有关，换个环境就不一样，书里不写它的值。

5. **运行**

   ```console
   run
   ```

   ```text gen=arena/arena.c@gcc-x64-debug file=gdb.txt
   Starting program: /home/you/arena/arena
   [Thread debugging using libthread_db enabled]
   Using host libthread_db library "/lib/x86_64-linux-gnu/libthread_db.so.1".
   Welcome to the arena. Three enemies are waiting.

   Breakpoint 1, show_status () at arena.c:29
   29	    struct Monster *enemy = &monsters[current];
   (gdb)
   ```

   路径是你自己放靶场的目录。开头两行是 GDB 交代它自己的事，不用管。游戏打出欢迎语，走到画状态的地方，停住了。最后两行是 GDB 在告诉你停在了哪里：`arena.c` 的第 29 行，后面跟着这一行的源码。

6. **看玩家**

   ```console
   print player
   ```

   ```text gen=arena/arena.c@gcc-x64-debug file=gdb.txt
   $1 = {hp = 100, max_hp = 100, gold = 0, score = 0}
   ```

   四个数一次都看到了。前面的 `$1` 是 GDB 给这个结果编的号。`print` 后面也可以只跟其中一项，名字用点连起来：

   ```console
   print player.score
   ```

   ```text gen=arena/arena.c@gcc-x64-debug file=gdb.txt
   $2 = 0
   ```

   名字前面加 `&`，问的是它在内存里的地址：

   ```console
   print &player.score
   ```

   ```text gen=arena/arena.c@gcc-x64-debug file=gdb.txt
   $3 = (int *) 0x… <player+12>
   ```

   这就是第 1 章里 `01005194` 那一类东西。地址前面括号里和后面尖括号里的内容现在不用管。

7. **改分数**

   ```console
   set var player.score = 999
   ```

   这一句没有输出。再打印一遍，确认改了：

   ```console
   print player
   ```

   ```text gen=arena/arena.c@gcc-x64-debug file=gdb.txt
   $4 = {hp = 100, max_hp = 100, gold = 0, score = 999}
   ```

8. **继续**

   ```console
   continue
   ```

   ```text gen=arena/arena.c@gcc-x64-debug file=gdb.txt
   Continuing.

   HP 100/100   Gold 0   Score 999
   Enemy: Rat, HP 30
   [a]ttack   [h]eal 20g   [q]uit
   > a
   You hit the Rat for 25.
   The Rat hits you for 5.

   Breakpoint 1, show_status () at arena.c:29
   29	    struct Monster *enemy = &monsters[current];
   (gdb)
   ```

   程序接着跑，画出来的第一帧里分数已经是 999。`> a` 那一行是你在键盘上敲的，这时候游戏在等输入，敲 `a` 回车就是打一下。打完这一下，程序回到画状态的地方，又停在断点上。断点不是只停一次，程序每经过一次都停。

![GDB 15.1 里，靶场停在了断点上，接着打印了玩家](first-reverse-linux-images/01-gdb-breakpoint.png)

9. **让游戏跑完**

   断点还在，每回合都要停一次。把它删掉：

   ```console
   delete
   ```

   ```text gen=arena/arena.c@gcc-x64-debug file=gdb.txt
   Delete all breakpoints, watchpoints, tracepoints, and catchpoints? (y or n) y
   ```

   GDB 先问一句，你答的 `y` 跟在后面。然后继续，在游戏里敲 `q` 退出：

   ```console
   continue
   ```

   ```text gen=arena/arena.c@gcc-x64-debug file=gdb.txt
   Continuing.

   HP 95/100   Gold 0   Score 999
   Enemy: Rat, HP 5
   [a]ttack   [h]eal 20g   [q]uit
   > q

   You leave the arena. Final score: 999
   [Inferior 1 (process …) exited normally]
   (gdb) quit
   ```

   最后一行方括号里的数字是进程号，每次都不一样。`quit` 退出 GDB。

<!--steps-end-->

## 停在断点上的那一刻

上一节把断点打在函数上。这一节打在一行上，看程序停下来的时候，究竟停在了哪一刻。

想知道一行是第几行，让 GDB 把源码带着行号打印出来：

```console
list attack
```

它一次显示十行，从函数前面的几行开始。再敲一次 `list` 往下翻：

```text gen=arena/arena.c@gcc-x64-debug file=gdb.txt
55	        player.gold += 10;
56	        player.score += 100;
57	        printf("The %s dies. You loot 10 gold and gain 100 score.\n", enemy->name);
58	        current++;
59	        return;
60	    }
61	    player.hp -= enemy->damage;
62	    printf("The %s hits you for %d.\n", enemy->name, enemy->damage);
63	}
64	
(gdb)
```

第 56 行是加分的那一句。把断点打在这里，运行，打老鼠两下：

```console
break 56
```

```text gen=arena/arena.c@gcc-x64-debug file=gdb.txt
Breakpoint 1 at 0x…: file arena.c, line 56.
(gdb) run
```

```text gen=arena/arena.c@gcc-x64-debug file=gdb.txt
Starting program: /home/you/arena/arena
[Thread debugging using libthread_db enabled]
Using host libthread_db library "/lib/x86_64-linux-gnu/libthread_db.so.1".
Welcome to the arena. Three enemies are waiting.

HP 100/100   Gold 0   Score 0
Enemy: Rat, HP 30
[a]ttack   [h]eal 20g   [q]uit
> a
You hit the Rat for 25.
The Rat hits you for 5.

HP 95/100   Gold 0   Score 0
Enemy: Rat, HP 5
[a]ttack   [h]eal 20g   [q]uit
> a
You hit the Rat for 25.

Breakpoint 1, attack () at arena.c:56
56	        player.score += 100;
(gdb)
```

第二下把老鼠打死了，程序走进加分的那一段，停在第 56 行。这时候看一眼玩家：

```console
print player
```

```text gen=arena/arena.c@gcc-x64-debug file=gdb.txt
$1 = {hp = 95, max_hp = 100, gold = 10, score = 0}
```

金币是 10，分数是 0。回头看屏幕上最近的一帧，写着的是 `Gold 0`。

第 55 行给金币，它已经执行过了。第 56 行给分数，它还没有。屏幕上那一帧是在这之前画的。==停下来的时候，断点那一行还没有执行==。

第 1 章你靠 Cheat Engine 的行为看出来一件事：屏幕上的数字是重画出来的结果，和内存里的数是两样东西。这一次不用推断，证据摆在眼前。`print` 说金币是 10，屏幕上写的是 0。

让它接着跑，这一行才轮到执行：

```console
continue
```

```text gen=arena/arena.c@gcc-x64-debug file=gdb.txt
Continuing.
The Rat dies. You loot 10 gold and gain 100 score.

HP 95/100   Gold 10   Score 100
Enemy: Wolf, HP 60
[a]ttack   [h]eal 20g   [q]uit
> ^C
Program received signal SIGINT, Interrupt.
0x… in __GI___libc_read (fd=0, buf=0x…, nbytes=1024) at ../sysdeps/unix/sysv/linux/read.c:26
warning: 26	../sysdeps/unix/sysv/linux/read.c: No such file or directory
```

分数加上了，程序接着画出了下一帧，又在等输入。这时候敲进去的是游戏在听，不是 GDB。要回到 GDB，按 <kbd>Ctrl</kbd> + <kbd>C</kbd>，程序被中断，停在它正等着读输入的地方。后面那句 `warning` 是 GDB 想显示这一行的源码，找不到文件，和前面 `list` 那句是一回事。

不想玩了，让被调试的程序就此结束：

```console
kill
```

```text gen=arena/arena.c@gcc-x64-debug file=gdb.txt
Kill the program being debugged? (y or n) y
[Inferior 1 (process …) killed]
(gdb)
```

## 在真实目标上：没有调试信息的时候

靶场是你自己写的，带着源码和调试信息。手里的程序未必这么齐全。把靶场的调试信息拿掉，看 GDB 还剩多少本事：

```console
gcc -O0 arena.c -o arena-plain
gdb -q ./arena-plain
```

拿它当练习是合适的。它是你自己写的程序，弄坏了重编一个就行。去掉调试信息以后，拿它当别人的程序来练。

还是按 `main` 下断点，运行，看玩家，打印源码：

```text gen=arena/arena.c@gcc-x64-debug file=gdb.txt
Reading symbols from ./arena-plain...
(No debugging symbols found in ./arena-plain)
(gdb) break main
Breakpoint 1 at 0x…
(gdb) run
Starting program: /home/you/arena/arena-plain
[Thread debugging using libthread_db enabled]
Using host libthread_db library "/lib/x86_64-linux-gnu/libthread_db.so.1".

Breakpoint 1, 0x… in main ()
(gdb) print player
'player' has unknown type; cast it to its declared type
(gdb) list
warning: 1	./elf/<built-in>: No such file or directory
(gdb)
```

下断点和停住是两个时刻。`break main` 敲下去的时候程序还没跑，GDB 告诉你断点设在了哪儿。`run` 以后程序跑到那里停住，GDB 再报告一次停在了哪儿。两个时刻的回答，带调试信息和不带的差别都在这里：

|                | 带 `-g`                                                     | 不带 `-g`                                                 |
| -------------- | ----------------------------------------------------------- | --------------------------------------------------------- |
| 启动时         | `Reading symbols from ./arena...`                           | 多一行 `(No debugging symbols found in ./arena-plain)`    |
| 下断点时       | `Breakpoint 1 at 0x…: file arena.c, line 66.`               | `Breakpoint 1 at 0x…`，没有文件和行号                     |
| 停住时         | `Breakpoint 1, main () at arena.c:66`，后面跟着这一行的源码 | `Breakpoint 1, 0x… in main ()`，只有一个地址              |
| `print player` | 四个数                                                      | `'player' has unknown type; cast it to its declared type` |
| `list`         | 源码                                                        | `warning: 1	./elf/<built-in>: No such file or directory`  |

程序运行用不着名字。可执行文件里装的是指令和数据，CPU 只认地址。函数名、变量名、类型、行号是另外存的，只给你和调试器用。拿掉它们，程序照样跑。

调试器靠的是其中两样。一样是函数名，就是你在源码里写的 `main`、`show_status`。编进文件以后，记的是这个名字在哪个地址，`break main` 靠它。

另一样是调试信息，是 `-g` 存进去的那份，记的是每个变量是什么类型、每一行源码对应哪条指令。`print player` 能列出四个数，停下来时能显示那一行源码，靠的是它。

不带 `-g` 的靶场还留着函数名，所以 `break main` 还能用，只是看不了变量。换一个真正别人的程序：Ubuntu 自带的 `ls`。它是系统自带的，只打开看，不运行，弄不坏。

```console
gdb -q /usr/bin/ls
```

```text
Reading symbols from /usr/bin/ls...
(No debugging symbols found in /usr/bin/ls)
(gdb) break main
Function "main" not defined.
Make breakpoint pending on future shared library load? (y or [n]) n
```

三份程序放在一起看：

![三份可执行文件里各有什么：指令和数据三份都有，CPU 运行只用这一样；函数名 arena 和 arena-plain 有，ls 没有；调试信息只有 arena 有](first-reverse-linux-images/02-whats-in-the-file.svg)

`ls` 启动时那句提示和靶场的一模一样，`main` 却下不了了。问话答 `n`。GDB 启动时只报调试信息在不在，不报函数名在不在，所以两份程序它说同一句话，能做的事却不一样。

`break main` 能下，是 GDB 先查到 `main` 这个名字，再找到它对应的地址。断点从来都是下在地址上的，名字只是帮你查出地址。名字没了，GDB 就查不到了，得你告诉它地址。

地址也没有全没。可执行文件的头里记着程序从哪儿开始执行，GDB 不用名字也读得到。还是在 `ls` 里：

```console
info file
```

```text
Symbols from "/usr/bin/ls".
Local exec file:
	`/usr/bin/ls', file type elf64-x86-64.
	Entry point: 0x6d30
```

后面还有一长串，是文件里每一段的地址范围。这个地址写在 `ls` 这个文件里，`ls` 的版本不同，数就不同，照自己屏幕上的敲。入口点不是 `main`，是编译器放进去的启动代码，由它往下调到 `main`。照着这个地址下断点，照样下得了：

```console
break *0x6d30
```

```text
Breakpoint 1 at 0x6d30
```

`*` 的意思是后面给的是地址，不是名字。

手里的程序没有调试信息的时候，就是这样，你能用的只剩地址。怎么只凭地址把程序看明白，是后面各章的事。

## 识别清单

| 看到什么                                                  | 想到什么                                                               |
| --------------------------------------------------------- | ---------------------------------------------------------------------- |
| 启动时有一行 `(No debugging symbols found in …)`          | 这个程序没带调试信息。自己编的程序，编译时加上 `-g`                    |
| `'player' has unknown type; cast it to its declared type` | 同上。GDB 找到了这个名字，不知道它是什么                               |
| `No symbol "socre" in current context.`                   | 名字敲错了。照源码再敲一遍                                             |
| `Function "sho_status" not defined.`，后面跟一句问话      | 函数名敲错了，或者这个程序里没有它的名字。问话答 `n`                   |
| `No line 1000 in the current file.`                       | 行号超出了文件。`list` 能看到源码到第几行                              |
| `Undefined command: "ls".  Try "help".`                   | 在 GDB 里敲了别的程序的命令。GDB 只认自己的命令，退出用 `quit`         |
| `No symbol "abc" in current context.`                     | `set var` 的右边要写一个数                                             |
| `(y or n)`                                                | GDB 在等你确认。答 `y` 或 `n`，答别的它会再问一遍                      |
| 断点下了，程序没停                                        | 程序没走到那一行。看它刚才的输出，是不是走了另一个分支                 |
| 停着的时候，屏幕上的数和 `print` 出来的不一样             | 屏幕上是上一帧。断点那一行和它前面几行已经改了内存，还没重画           |
| 程序停着，敲游戏的命令没反应                              | 现在是 GDB 在听。要接着玩，先 `continue`                               |

## 练习

<details>
<summary>练习 1：打赢靶场</summary>

把血量改掉，然后一路按 `a`，看到 `You clear the arena.`。

提示：断点打在 `show_status` 上，`set var` 改的是 `player.hp`。改完把断点删掉。

> [!NOTE]- 答案
> 第一次停下来的时候执行 `set var player.hp = 1000`，`delete`，`continue`。第一帧是 `HP 1000/100   Gold 0   Score 0`。连按十次 `a`，最后是 `You clear the arena. Final score: 300`。

</details>

<details>
<summary>练习 2：白喝一瓶药</summary>

喝一瓶药要 20 金币。把断点打在扣钱那一行的前面，趁程序停着把金币改多，让这一次喝药不花钱。

提示：`list heal`，再敲一次 `list` 往下翻，找到扣金币的那一行。钱不够的时候程序走的是另一个分支，到不了那一行，得先打够 20 金币。

> [!NOTE]- 答案
> 扣钱的是第 42 行，`break 42`。打五下，金币正好 20，按 `h`，程序停在 `player.gold -= 20;` 的前面。`set var player.gold = 100`，`continue`。喝完是 `HP 100/100   Gold 80   Score 200`。

</details>

## 延伸阅读

- [Debugging with GDB](https://sourceware.org/gdb/current/onlinedocs/gdb/)：GDB 的官方手册，英文。这一章用到的每一条命令，里面都有更长的说明。

## 本章附件

- 靶场的源码 `arena.c`：[attachments/arena](https://github.com/kuops/kuops.github.io/tree/main/attachments/arena)。
