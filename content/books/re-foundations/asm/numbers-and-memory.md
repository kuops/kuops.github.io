---
title: "数与内存"
description: "十六进制怎么读写，字节在内存里怎么排，负数怎么表示。"
order: 1
---

读汇编之前，先要认得汇编里的数。调试器给你看的数几乎全是十六进制。同一个数，按字节看和按整个看不一样。负数看上去也不像负数。

这一章讲三件事：十六进制怎么读写，几个字节的数在内存里怎么排，负数怎么表示。每个知识点都从你自己写的一个小程序里看一遍，最后回到第 1 章改过的扫雷雷数。

## 为什么要学汇编

前三章你改过内存里的数，也让一个程序在半路上停下来过。两次都是工具替你找到地方：Cheat Engine 扫出地址，GDB 按你给的名字停下。换一个你没写过、也没人告诉你名字的程序，就没有现成的地址可用了。这时要读的是程序自己，读的就是汇编。

CPU 执行的是机器码。机器码是一串二进制数。汇编是机器码的逐条对照，一条机器指令对应一行汇编文本。

你用 C 写的代码，编译器先翻译成机器码。调试器打开程序以后，再把机器码翻译回汇编显示给你。从 C 到汇编，信息少了一些，但够你看懂程序在做什么。

逆向常用的汇编指令不多，十几条。接下来的几章把最要紧的过一遍，后面会反复练。

## 位、字节和字

内存按字节编号。汇编里的数按字节、字、双字、四字分四档，每一档是前一档的两倍宽。

位（bit）是最小的单位，只有 0 和 1 两种值。一位就是一个开关：开是 1，关是 0。数字、文字、图片、程序，存起来都是一串位。单独一位能表示的东西太少，所以位总是组合起来用。

8 个位排在一起是一个字节（byte）。一个字节有 2^8^ 种不同的状态，也就是 256 种。按无符号整数读，是 0 到 255，写成十六进制是 `0x00` 到 `0xFF`。内存的最小可寻址单位就是字节：每个字节有一个地址，没有比字节更小的单位能单独取到。

一个地址对应一个字节，32 位和 64 位程序都一样。32 位、64 位说的是地址这个数本身有多宽，不是说一个地址管几个字节。

8 个位一组，是因为 8 位刚好放得下一个英文字母的 ASCII 编码。这个做法从早期计算机沿用到了今天。

比字节大的数，汇编里有固定的叫法：

| 名称 | 英文        | 位数 | 字节数 | C 里的类型  |
| ---- | ----------- | ---- | ------ | ----------- |
| 字节 | byte        | 8    | 1      | `char`      |
| 字   | word        | 16   | 2      | `short`     |
| 双字 | double word | 32   | 4      | `int`       |
| 四字 | quad word   | 64   | 8      | `long long` |

这些叫法在汇编里是定死的：字永远是 16 位，和程序是多少位没有关系。

两种位数下，`int` 都是 4 字节，`long long` 都是 8 字节。地址不一样。

32 位程序里地址这个数是 4 字节，一个双字。64 位程序里是 8 字节，一个四字。指针变量里存的就是地址，所以它跟着地址变宽。

## 十六进制

调试器和反汇编工具里的数，几乎全是十六进制（hexadecimal）。它用 `0` 到 `9` 和 `A` 到 `F` 这 16 个符号，`A` 是 10，`F` 是 15。

用十六进制，是因为它和二进制对得整齐：每 4 个二进制位，正好写成 1 个十六进制位。

```text
二进制      十六进制    十进制
0000        0           0
0001        1           1
0010        2           2
...         ...         ...
1001        9           9
1010        A           10
1011        B           11
1100        C           12
1101        D           13
1110        E           14
1111        F           15
```

所以一个字节正好写成两位十六进制。从中间切开，每四位对应一位：

![一个字节的二进制 1011 0100 从中间分成两组，1011 对应 B，0100 对应 4，合起来是 0xB4，也就是十进制的 180](numbers-and-memory-images/01-bin-to-hex.svg)

反过来，看到两位十六进制，每一位展开成四位二进制，拼起来就是那 8 位。

数比两位长的时候，从右往左每两位切成一个字节。`0x12345678` 切成 `12`、`34`、`56`、`78` 四个字节。位数是奇数的话，先在左边补一个 `0` 再切：`0xABC` 是 `0A` 和 `BC` 两个字节。

同一个数，在不同的工具里写法不一样。下表是 `0x12345678` 这个数在各处的样子，后面的最小实验里会逐个见到：

| 写法                | 在哪儿                         | 写出来        |
| ------------------- | ------------------------------ | ------------- |
| 前面加 `0x`         | C 源码，GDB                    | `0x12345678`  |
| 后面加 `H`          | MSVC 输出的汇编列表            | `012345678H`  |
| 什么也不加          | x64dbg，`dumpbin` 的字节转储   | `12345678`    |
| 十进制，什么也不加  | GCC 输出的汇编列表             | `305419896`   |

最后一行要当心。GCC 的汇编列表里，数按十进制写。同一个数，MSVC 写成 `012345678H`，GCC 写成 `305419896`。

带 `H` 后缀的数，如果第一位是 `A` 到 `F`，前面要补一个 `0`，不然汇编器会把它当成一个名字。所以 -2 写成 `0fffffffeH`。

大小写不重要，`0xABCD` 和 `0xabcd` 是同一个数。GCC 这一侧的工具写小写，微软的工具写大写。

没有前缀也没有后缀的数，一般是十进制。x64dbg 不是：它的地址、寄存器、内存窗口都不带前缀，全是十六进制。用一个新的工具之前，先弄清它按哪种进制显示。

## 字节序

一个数占好几个字节的时候，x86 把写在最右边的那个字节放在地址最小的位置。这叫小端（little endian）。

前面说过，一个字节写成两位十六进制。四个字节的 `0x12345678` 按字节切开，从左到右是 `12`、`34`、`56`、`78`。最右边的 `78` 叫低字节，最左边的 `12` 叫高字节。

它在内存里，从低地址到高地址，也就是从地址小的一头数过去，依次是 `78`、`56`、`34`、`12`，和写数的顺序正好反过来。

![变量 distance 的值是 0x12345678，在内存里从低地址到高地址依次是 78、56、34、12 四个字节](numbers-and-memory-images/02-byte-order.svg)

图里的地址是一次实测的值，只在那一次成立。

==多字节的数在内存里低字节在前，读的时候要从右往左拼回去==。在内存窗口里看到 `78 56 34 12`，先知道它是一个四字节的数，再倒过来读成 `0x12345678`。

字节怎么排是 CPU 定的。x86 的两种位数都是小端，Windows 和 Linux 上一样。有的 CPU 是大端（big endian），高字节放在低地址。x86 上碰不到大端，知道有这个名字就行。

字节序只有按字节看的时候才看得出来。编译器的汇编列表里，数还是按数值写的。要亲眼看字节，得去看文件里的字节，或者程序跑起来以后的内存。最小实验两样都看。

## 负数怎么表示

有符号整数用补码（two\'s complement）表示。最高位是 1 的就是负数。负数的绝对值，由它的字节取反加一得到。

前面说的都是无符号（unsigned）整数，一个字节存 0 到 255。程序里要用负数。字节没有变，还是那 256 个状态，换一种读法：劈成两半，最高位当符号位，`0` 开头的是非负数，`1` 开头的是负数。按数值从小到大排是这样：

![八位有符号整数按数值从小到大排，负数从 -128 到 -1 对应 0x80 到 0xFF，正数和 0 从 0 到 127 对应 0x00 到 0x7F](numbers-and-memory-images/03-twos-complement-line.svg)

几个关键数字：

1. 正数从 `0x01` 到 `0x7F`，最高位是 0。最大是 `0x7F`，也就是 127。
2. 负数从 `0x80` 到 `0xFF`，最高位是 1。最小是 `0x80`，也就是 -128。
3. `0x00` 归在正数那一边。正数连 0 一共 128 个，负数也是 128 个，加起来还是 256。

负数和十六进制怎么对应，规则是取反加一：先写它的绝对值，每一位取反，再加 1。拿 -2 举例，先写 2，它的八位是 `0000 0010`：

![求 -2 的补码：0000 0010 按位取反得 1111 1101，也就是 0xFD，再加一得 1111 1110，也就是 0xFE](numbers-and-memory-images/04-twos-complement-steps.svg)

反过来，看到 `0xFE` 怎么知道它是 -2：同样的操作再做一遍，得到的就是它的绝对值。

![从 0xFE 还原出 -2：1111 1110 按位取反得 0000 0001，也就是 0x01，再加一得 0000 0010，也就是 2](numbers-and-memory-images/05-twos-complement-reverse.svg)

`0xFF` 自己算一遍：取反得 `0000 0000`，加一得 `0000 0001`，是 1。所以 `0xFF` 是 -1。

取反加一为什么行得通：一个数和它取反的结果加起来，每一位都是 1，得到全 1。全 1 再加 1，进位丢了，剩下全 0。也就是说，`x` 加上 `(~x + 1)` 等于 0。和 `x` 加起来等于 0 的那个数就是 `-x`。

> [!TIP] 一眼看出正负
> 看整个数最左边那一位十六进制。它是 `8` 到 `F`，二进制的最高位就是 1，按有符号数读是负数。`0xFE` 是负数，`0x7F` 不是。`0xFFFFFFFE` 也是负数，看的是最左边那一位，不是最后一个字节。

## 各种位数的范围

用 8 位讲的这些原理，对 16 位、32 位、64 位完全一样，只是位数多了，范围大了。

| 位数 | 无符号范围                         | 有符号范围                                                | 最大正数               | 最小负数                  |
| ---- | ---------------------------------- | --------------------------------------------------------- | ---------------------- | ------------------------- |
| 8    | 0 到 255                           | -128 到 127                                               | `0x7F`                 | `0x80`                    |
| 16   | 0 到 65,535                        | -32,768 到 32,767                                         | `0x7FFF`               | `0x8000`                  |
| 32   | 0 到 4,294,967,295                 | -2,147,483,648 到 2,147,483,647                           | `0x7FFFFFFF`           | `0x80000000`              |
| 64   | 0 到 18,446,744,073,709,551,615    | -9,223,372,036,854,775,808 到 9,223,372,036,854,775,807   | `0x7FFFFFFFFFFFFFFF`   | `0x8000000000000000`      |

规律一眼能看出来：

- 最大正数永远是 `0x7F` 后面全是 `F`：最高位 0，其余全是 1。
- 最小负数永远是 `0x80` 后面全是 `0`：最高位 1，其余全是 0。
- -1 永远是全 `F`：8 位是 `0xFF`，32 位是 `0xFFFFFFFF`。

==同一个十六进制值，按无符号读和按有符号读，是两个数==。`0xFFFFFFFF` 按无符号读是 4,294,967,295，按有符号读是 -1。程序把它当哪一种用，取决于上下文。

负数换成更宽的类型，左边补的全是 `F`。-2 的八位是 `0xFE`，32 位是 `0xFFFFFFFE`，64 位是 `0xFFFFFFFFFFFFFFFE`。所以在 64 位程序里看到一长串 `F` 打头的数，它是一个负数，取反加一才知道是几。

32 位程序里的地址和 `int` 都是 32 位，32 位那一行的范围你天天会见。64 位程序里 `int` 还是 32 位，地址换成了 64 位那一行。

## 小数

这一章只讲整数。小数在计算机里是另一套编码，叫浮点数，标准是 IEEE 754。它把一串位拆成三段：符号位、指数、尾数，像科学计数法那样存。所以 `0.1` 在内存里不是你想的那样，`0.1 + 0.2` 也不精确等于 `0.3`。

> [!NOTE] 浮点放到第 12 章
> 逆向里碰到的多是整数：crackme 的注册码，游戏里的血量和金币。浮点主要出现在图形和物理计算里。这一章不展开，第 12 章讲浮点指令的时候一起讲。

## 从 C 源码到机器码

你写的 C 要经过编译和链接，才变成能运行的程序。调试器打开的是最后那个程序，给你看的汇编是从机器码翻译回来的，不是你写的那份 C。

```mermaid
---
config:
  look: handDrawn
  flowchart:
    stepNumbers: true
---
flowchart LR
    A["C 源代码"] e1@-->|"编译"| B["目标文件"]
    B e2@-->|"链接"| C["可执行文件"]
    C e3@-->|"反汇编"| D["调试器里的汇编"]

    e1@{ step: 1 }
    e2@{ step: 2 }
    e3@{ step: 3 }
```

| 步骤   | 做什么                                   | 得到什么           |
| ------ | ---------------------------------------- | ------------------ |
| 编译   | 把 C 翻译成汇编，再翻成机器码            | 目标文件           |
| 链接   | 把目标文件和用到的库合成一个文件         | 可执行文件         |
| 反汇编 | 把机器码翻译回汇编，一条指令对一行       | 调试器里的汇编     |

编译这一步回不去。编译完以后，局部变量名、注释、原来的代码结构都不在了。留下来的有字符串，导入和导出的函数名，有时还有调试信息。第 3 章编译时加的 `-g`，多出来的就是调试信息。

所以汇编是你能拿到的、最接近源码的东西。

## 最小实验：一个数在内存里长什么样

下面这个程序有六个全局变量，每个演示一种宽度。程序把每个变量的地址打印出来，最后等一下回车，好让调试器有时间看。

```c file=bytes.c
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
```

六个变量都定义在函数外面，是全局变量。它们在程序跑起来之前就有了固定的地址，从文件里就能看到。第 3 章的 `running` 定义在 `main` 里面，是局部变量，跑的时候才在栈上现占地方，那一章的断点就是为此停在半路上的。栈是第 10 章的内容。

`timestamp`、`distance`、`year`、`level` 的类型分别是四字、双字、字、字节，四种宽度各占一档。初值里的数字 `1234` 挨着排，哪个字节在哪儿，一眼能认出来。`balance` 是一个负数。`pointer` 先空着，`main` 的第一行让它指向 `distance`，所以 `pointer` 里存的数就是 `distance` 的地址。

把 `bytes.c` 放进一个单独的目录。实验分四步：编译，看编译器怎么写这几个数，看文件里的字节，运行起来看内存。

<!--steps-->

1. **编译**

   三个平台各编一次，都不优化。Windows 两列在进了对应位数编译环境的 PowerShell 窗口里编，进环境的两条命令在第 2 章。

   <!--tab:Windows x64-->

   ```powershell
   cl /nologo /W3 /FAs bytes.c /Fe:bytes-x64.exe
   ```

   ```text gen=re-foundations/asm/numbers-and-memory/bytes.c@msvc-x64-debug file=cl.txt
   bytes.c
   ```

   <!--tab:Windows x86-->

   ```powershell
   cl /nologo /W3 /FAs bytes.c /Fe:bytes-x86.exe
   ```

   ```text gen=re-foundations/asm/numbers-and-memory/bytes.c@msvc-x86-debug file=cl.txt
   bytes.c
   ```

   <!--tab:Linux x64-->

   ```console
   gcc -g -O0 bytes.c -o bytes
   gcc -O0 -S bytes.c -o bytes.s
   gcc -O0 -c bytes.c -o bytes.o
   ```

   <!--tabs-end-->

   `/FAs` 让 MSVC 把生成的汇编写进 `bytes.asm`。不带 `s` 也行，列表文件还是叫这个名字；要是带了 `c`，连机器码一起输出，文件名就变成 `bytes.cod` 了。

   GCC 分开做。`-S` 只编译，不汇编，输出 `bytes.s`。`-c` 输出目标文件（object file）`bytes.o`。带 `-g` 的那一个编出来的是等下要在 GDB 里跑的程序。

2. **看编译器怎么写这几个数**

   <!--tab:Windows x64-->

   ```asm gen=re-foundations/asm/numbers-and-memory/bytes.c@msvc-x64-debug file=bytes.asm {11-15}
   PUBLIC	timestamp
   PUBLIC	distance
   PUBLIC	balance
   PUBLIC	year
   PUBLIC	level
   PUBLIC	pointer
   _BSS	SEGMENT
   pointer	DQ	01H DUP (?)
   _BSS	ENDS
   _DATA	SEGMENT
   timestamp DQ	123456789abcdef0H
   distance DD	012345678H
   balance	DD	0fffffffeH
   year	DW	01234H
   level	DB	012H
   _DATA	ENDS
   ```

   <!--tab:Windows x86-->

   ```asm gen=re-foundations/asm/numbers-and-memory/bytes.c@msvc-x86-debug file=bytes.asm {11-15}
   PUBLIC	_timestamp
   PUBLIC	_distance
   PUBLIC	_balance
   PUBLIC	_year
   PUBLIC	_level
   PUBLIC	_pointer
   _BSS	SEGMENT
   _pointer DD	01H DUP (?)
   _BSS	ENDS
   _DATA	SEGMENT
   _timestamp DQ	123456789abcdef0H
   _distance DD	012345678H
   _balance DD	0fffffffeH
   _year	DW	01234H
   _level	DB	012H
   _DATA	ENDS
   ```

   <!--tab:Linux x64-->

   ```asm gen=re-foundations/asm/numbers-and-memory/bytes.c@gcc-x64-debug file=bytes.s {7}
   	.globl	timestamp
   	.data
   	.align 8
   	.type	timestamp, @object
   	.size	timestamp, 8
   timestamp:
   	.quad	1311768467463790320
   	.globl	distance
   	.align 4
   	.type	distance, @object
   	.size	distance, 4
   distance:
   	.long	305419896
   	.globl	balance
   	.align 4
   	.type	balance, @object
   	.size	balance, 4
   balance:
   	.long	-2
   	.globl	year
   	.align 2
   	.type	year, @object
   	.size	year, 2
   year:
   	.value	4660
   	.globl	level
   	.type	level, @object
   	.size	level, 1
   level:
   	.byte	18
   	.globl	pointer
   	.bss
   	.align 8
   	.type	pointer, @object
   	.size	pointer, 8
   pointer:
   	.zero	8
   ```

   <!--tabs-end-->

   三个编译器都是按数值写的，没有按字节写。高亮的那几行，行首是变量名，后面是留多大地方、放什么数：

   | MSVC 的写法 | GCC 的写法 | 留多大 | 书里对应的那一档 |
   | ----------- | ---------- | ------ | ---------------- |
   | `DB`        | `.byte`    | 1 字节 | 字节             |
   | `DW`        | `.value`   | 2 字节 | 字               |
   | `DD`        | `.long`    | 4 字节 | 双字             |
   | `DQ`        | `.quad`    | 8 字节 | 四字             |

   GCC 那一列，每个变量前面以点开头的几行是给汇编器的附加信息，比如对齐到几的倍数、占几个字节。现在不用管它们，只看带数的那一行。

   两处差别：

   - MSVC 用带 `H` 后缀的十六进制，GCC 用十进制。`distance` 在 MSVC 那里是 `012345678H`，在 GCC 那里是 `305419896`，是同一个数。
   - 32 位那一列，变量名前面多一个下划线。这是 32 位 Windows 上的老规矩，后面讲函数名的时候还会碰到。

   `pointer` 没有初值，编译器把它放在另一个段里，只留了地方。64 位下它是 `DQ`，8 个字节。32 位下是 `DD`，4 个字节。指针有多宽，不用运行程序，从这里就能看出来。

3. **看文件里的字节**

   <!--tab:Windows x64-->

   ```powershell
   dumpbin /rawdata bytes.obj
   ```

   输出很长，只有放这几个数的那一段要紧：

   ```text gen=re-foundations/asm/numbers-and-memory/bytes.c@msvc-x64-debug file=dumpbin-rawdata.txt
     RAW DATA #3
       00000000: F0 DE BC 9A 78 56 34 12 78 56 34 12 FE FF FF FF
       00000010: 34 12 12 00 00 00 00 00 74 69 6D 65 73 74 61 6D
   ```

   <!--tab:Windows x86-->

   ```powershell
   dumpbin /rawdata bytes.obj
   ```

   输出很长，只有放这几个数的那一段要紧：

   ```text gen=re-foundations/asm/numbers-and-memory/bytes.c@msvc-x86-debug file=dumpbin-rawdata.txt
     RAW DATA #3
       00000000: F0 DE BC 9A 78 56 34 12 78 56 34 12 FE FF FF FF
       00000010: 34 12 12 00 74 69 6D 65 73 74 61 6D 70 20 20 20
   ```

   <!--tab:Linux x64-->

   ```console
   objdump -s -j .data bytes.o
   ```

   ```text gen=re-foundations/asm/numbers-and-memory/bytes.c@gcc-x64-debug file=objdump-data.txt
   Contents of section .data:
    0000 f0debc9a 78563412 78563412 feffffff
    0010 341212
   ```

   <!--tabs-end-->

   左边的 `00000000` 和 `0000` 是这一段里的偏移，从 0 开始数。右边每一列是一个字节。`dumpbin` 每个字节之间留了空格，全大写；`objdump` 四个字节连成一列，全小写。

   对着上一张表，从偏移 0 开始读：

   - `F0 DE BC 9A 78 56 34 12` 是 `timestamp`。倒过来读是 `9ABCDEF0 12345678`，正是编译器写的 `123456789abcdef0H`。
   - `78 56 34 12` 是 `distance`，倒过来是 `0x12345678`。
   - `FE FF FF FF` 是 `balance`，倒过来是 `0xFFFFFFFE`，按补码读是 -2。
   - `34 12` 是 `year`，`12` 是 `level`。

   这是第一次亲眼看到字节序：编译器按数值写，文件里的字节是倒过来的。三个平台这一段完全相同。

   `level` 后面还跟着几个 `00`，再往后是 `74 69 6D 65 73 74 61 6D`，那是 ASCII 的 `timestam`，`timestamp` 那一行 `printf` 用的字符串，从这里开始。它的顺序是正的，不用倒过来读。字符串一个字符占一个字节，没有跨字节的顺序问题。要倒过来读的只有占了几个字节的整数。

   那几个 `00` 是编译器填的空位，让下一个数据落在整数倍的位置上，叫对齐。64 位下填了五个，32 位下填了一个。对齐是第 21 章的内容，这里只要认得它们不是你的数据。

4. **运行起来，看内存**

   `pointer` 的值要到 `main` 跑起来才有。文件里的字节和内存里的字节是不是一样，也要看了才知道。三个平台都是等程序跑完所有的 `printf`、停在 `getchar` 这一行，再去看。

   <!--tab:Windows x64-->

   用 x64dbg 打开 `bytes-x64.exe`。按 `F9` 运行。它先会停在系统断点和程序的入口上，每停一次就再按一次 `F9`。最后屏幕上弹出一个控制台窗口，打印了七行地址，停在 `press Enter to exit`。

   那个控制台窗口留着。程序一退出，它的内存就没了。

   切回 x64dbg。在左下角的“内存 1”里按 <kbd>Ctrl</kbd> + <kbd>G</kbd>，输入控制台里 `distance` 那一行后面的地址，回车。

   内存窗口一行是 16 个字节。最左边一列是这一行第一个字节的地址，中间是字节，右边是这些字节的 ASCII。转到 `distance` 的地址以后，从那里起横着数四个字节。

   ![x64dbg（2026-05-27 的快照）运行着 64 位的 bytes-x64.exe，内存窗口转到了 distance 的地址，从那里起的四个字节是 78 56 34 12](numbers-and-memory-images/06-x64dbg-dump.png)

   <!--tab:Windows x86-->

   用 x32dbg 打开 `bytes-x86.exe`。按 `F9` 运行，每停一次就再按一次 `F9`。最后弹出一个控制台窗口，打印了七行地址，停在 `press Enter to exit`。地址是八位，64 位下是十六位。

   控制台窗口留着。切回 x32dbg，在左下角的“内存 1”里按 <kbd>Ctrl</kbd> + <kbd>G</kbd>，输入控制台里 `distance` 那一行后面的地址，回车。从那里起横着数四个字节，是 `78 56 34 12`，和 64 位下一样。

   再按一次 <kbd>Ctrl</kbd> + <kbd>G</kbd>，输入 `pointer` 那一行后面的地址。它只占四个字节，64 位下是八个。倒过来拼回去，正是 `distance` 的地址。

   <!--tab:Linux x64-->

   ```console
   gdb -q ./bytes
   ```

   下面依次敲的是 `break 20`、`run`，然后几条 `x` 命令。

   - **`break 20`**：`20` 是 `bytes.c` 的行号，从文件第一行数起，空行也算。第 20 行是 `getchar()`。程序跑到这一行、还没执行它的时候停下，这时上面七行地址都已经打出来了。拿不准一行是第几行，用第 3 章的 `list` 让 GDB 把源码带着行号打出来。
   - **`x/4xb &distance`**：`x` 是看内存的命令。斜杠后面三项依次是看几个单位、按什么格式显示、每个单位多大，`4xb` 是四个单位、十六进制、一个字节。最后是 `&distance`，就是 `distance` 的地址，从这儿开始看。整句的意思是从 `distance` 的地址开始，把四个字节按十六进制打出来。

   `4xb` 中间那个字母管格式：`x` 是十六进制，`d` 是十进制，按有符号读。

   ```text gen=re-foundations/asm/numbers-and-memory/bytes.c@gcc-x64-debug file=gdb.txt
   Reading symbols from ./bytes...
   (gdb) break 20
   Breakpoint 1 at 0x1280: file bytes.c, line 20.
   (gdb) run
   Starting program: /home/you/bytes/bytes
   [Thread debugging using libthread_db enabled]
   Using host libthread_db library "/lib/x86_64-linux-gnu/libthread_db.so.1".
   timestamp     0x555555558010
   distance      0x555555558018
   balance       0x55555555801c
   year          0x555555558020
   level         0x555555558022
   pointer       0x555555558030
   pointer holds 0x555555558018
   press Enter to exit

   Breakpoint 1, main () at bytes.c:20
   20	    getchar();
   (gdb) x/4xb &distance
   0x555555558018 <distance>:	0x78	0x56	0x34	0x12
   (gdb) x/4xw &distance
   0x555555558018 <distance>:	0x12345678	0xfffffffe	0x00121234	0x00000000
   (gdb) x/8xb &timestamp
   0x555555558010 <timestamp>:	0xf0	0xde	0xbc	0x9a	0x78	0x56	0x34	0x12
   (gdb) x/1xg &timestamp
   0x555555558010 <timestamp>:	0x123456789abcdef0
   (gdb) x/4xb &balance
   0x55555555801c <balance>:	0xfe	0xff	0xff	0xff
   (gdb) x/dw &balance
   0x55555555801c <balance>:	-2
   (gdb) print balance
   $1 = -2
   (gdb) print/x balance
   $2 = 0xfffffffe
   (gdb) x/8xb &pointer
   0x555555558030 <pointer>:	0x18	0x80	0x55	0x55	0x55	0x55	0x00	0x00
   ```

   `x` 打出来的每一行分三段。开头的地址是从哪儿开始看的。尖括号里是 GDB 认出来的变量名。后面是从那个地址起，每个字节的值。

   开头的 `0x555555558018` 就是 `distance` 的地址。往上翻，程序自己打印的 `distance 0x555555558018` 是同一个数。`printf` 里 `(void *)&distance` 打印的是它，这里 `&distance` 看的也是它。

   单位的大小还能写 `h`、`w`、`g`：`h` 是两个字节，`w` 是四个字节，`g` 是八个字节。所以 `x/dw &balance` 是按十进制读一个四字节的数，GDB 给的是 -2。GDB 里的 `w` 是四个字节，和汇编里“字是 16 位”的叫法不一样，别混了。

   看完以后 `kill`，答 `y`，再 `quit`。

   <!--tabs-end-->

<!--steps-end-->

三个平台看到的是同一回事。内存里这十几个字节，和第 3 步文件里的那一段逐个相同：带初值的全局变量，是加载程序的时候从文件里原样搬进内存的。

拿 GDB 这一段对着读：

- 同一个地址 `0x555555558018`，`x/4xb` 按一个字节读，给的是 `0x78 0x56 0x34 0x12`。`x/4xw` 按四个字节读，第一个给的是 `0x12345678`。字节没有变，是你让它按多宽去拼。
- `x/4xw &distance` 要了四个四字节的数，GDB 就从 `distance` 起往后连着读了 16 个字节，不管变量的边界。第二个 `0xfffffffe` 是 `balance`。第三个 `0x00121234` 是 `year`、`level` 和一个填充的 `00`。第四个是填充。
- `balance` 的字节是 `fe ff ff ff`。`x/dw` 给 -2，`print balance` 也给 -2，因为源码里它声明成了 `int`，GDB 按有符号整数读。`print/x balance` 给 `0xfffffffe`。同一个数的几种写法，你会在工具里轮流碰到。
- `pointer` 那一行打印的地址是 `0x555555558030`。它的八个字节是 `18 80 55 55 55 55 00 00`，从右往左拼回去是 `0x0000555555558018`，正是上面 `distance` 那一行的地址。`pointer holds` 那一行打印的也是它。32 位下 `pointer` 只占四个字节，拼回去是一个八位的地址。

实验的结果汇成一张表。字节按 `dumpbin` 的写法，大写：

| 变量        | 宽度              | 内存里的字节                    | 按整个数读                  |
| ----------- | ----------------- | ------------------------------- | --------------------------- |
| `timestamp` | 8                 | `F0 DE BC 9A 78 56 34 12`       | `0x123456789ABCDEF0`        |
| `distance`  | 4                 | `78 56 34 12`                   | `0x12345678`                |
| `balance`   | 4                 | `FE FF FF FF`                   | `0xFFFFFFFE`，也就是 -2     |
| `year`      | 2                 | `34 12`                         | `0x1234`                    |
| `level`     | 1                 | `12`                            | `0x12`                      |
| `pointer`   | 8，32 位下是 4    | 每次运行都不一样                | `distance` 的地址           |

地址本身也是数。你直接运行 `bytes`，每次打印的地址都不一样，系统每次把程序放到不同的地方。在 GDB 里跑，地址是固定的，因为 GDB 启动程序时默认关掉了地址随机化，`show disable-randomization` 能看到这个开关是开着的。上面这些地址是作者机器上的值，换一台机器是别的数。

## 在真实目标上：扫雷的雷数

第 1 章你在 Cheat Engine 里把扫雷的雷数从 10 改成了 5。现在能读懂那一步里的每一个数了。

- CE 地址那一列写的是 `01005194`。它是十六进制，CE 的地址不带 `0x`。
- 值那一列写的是 `10`，后来是 `5`。它是十进制，“十六进制”那个复选框没有勾。
- 类型是 4 字节。CE 按四字节的整数去找，所以找到的是占了四个字节的那个数。
- 这个地址开始的四个字节是 `0A 00 00 00`。`0A` 就是 10。改成 5 以后是 `05 00 00 00`，只有第一个字节变了。10 和 5 都不到 256，占最低的那一个字节就够了，后面三个字节本来就是 0。

自己看一遍。扫雷是 32 位程序，用 x32dbg：

<!--steps-->

1. **打开并运行**

   用 x32dbg 打开 `winmine.exe`，按 `F9` 运行。每停一次就再按一次 `F9`，直到扫雷的窗口出来。

2. **转到那个地址**

   在“内存 1”里按 <kbd>Ctrl</kbd> + <kbd>G</kbd>，输入 `1005194`，回车。从那里起的四个字节是 `0A 00 00 00`。

   ![x32dbg（2026-05-27 的快照）运行着扫雷，内存窗口转到了 01005194，从那里起的四个字节是 0A 00 00 00](numbers-and-memory-images/07-x32dbg-winmine-counter.png)

<!--steps-end-->

这个地址在谁的机器上都一样。扫雷每次都加载到 `01000000` 开始的地方。你自己编的 `bytes` 不是，每次运行地址都会变。差在文件头里的一项设置，卷二讲文件格式的时候再说。

扫雷的地址 `01005194` 是八个十六进制位，四个字节。前面 `bytes-x64.exe` 打印的地址是十六位，八个字节。这是 32 位程序和 64 位程序在看内存时最直观的差别。

Linux 这一列用第 3 章的靶场。把它带 `-g` 编出来的那一个再拿来，在 GDB 里看玩家的四个数：

```console
gdb -q ./arena
```

```text gen=arena/arena.c@gcc-x64-debug file=gdb.txt
Reading symbols from ./arena...
(gdb) break show_status
Breakpoint 1 at 0x11b5: file arena.c, line 29.
(gdb) run
Starting program: /home/you/arena/arena
[Thread debugging using libthread_db enabled]
Using host libthread_db library "/lib/x86_64-linux-gnu/libthread_db.so.1".
Welcome to the arena. Three enemies are waiting.

Breakpoint 1, show_status () at arena.c:29
29	    struct Monster *enemy = &monsters[current];
(gdb) print player
$1 = {hp = 100, max_hp = 100, gold = 0, score = 0}
(gdb) print &player
$2 = (struct Player *) 0x555555558010 <player>
(gdb) x/4xw &player
0x555555558010 <player>:	0x00000064	0x00000064	0x00000000	0x00000000
(gdb) x/16xb &player
0x555555558010 <player>:	0x64	0x00	0x00	0x00	0x64	0x00	0x00	0x00
0x555555558018 <player+8>:	0x00	0x00	0x00	0x00	0x00	0x00	0x00	0x00
```

`player` 的四个成员都是 `int`，在内存里连着放了 16 个字节，四个成员的起始地址依次差 4。

- `x/4xw &player`：这 16 个字节，每 4 个字节拼成一个数，拼 4 个，就是四个成员。第一个 `0x00000064` 是血量。
- `x/16xb &player`：同样的 16 个字节，一个字节一个字节地看。16 个字节一行放不下，GDB 分成两行，第二行开头是从 `player` 往后数 8 个字节的地址，`<player+8>` 也是这个意思。

`print player` 按十进制给的是血量 100。另外两条按十六进制给的是 `0x64` 和 `64 00 00 00`。三个答案是同一个数，只是读的宽度和进制不同。

后八个字节都是 0，是金币和分数。第 3 章你改过的分数排在最后四个字节。

## 识别清单

| 看到什么                                           | 想到什么                                                         |
| -------------------------------------------------- | ---------------------------------------------------------------- |
| `0x` 开头的数                                      | 十六进制。C 源码和 GDB 这么写                                    |
| 结尾带 `H` 的数                                    | 十六进制。MSVC 输出的汇编这么写                                  |
| 一串不带任何标记的数字和字母                       | 要看是哪个工具。x64dbg 和 `dumpbin` 不写前缀，它们给的是十六进制 |
| MSVC 列表里的 `H` 数，和 GCC 列表里的一个整数      | 一个是十六进制，一个是十进制。换算一下，数一样就是同一个数       |
| 源码里写 `0x12345678`，内存里是 `78 56 34 12`      | 小端。低字节在低地址，从右往左拼回去                             |
| 列表里是 `DQ`、`DD`、`DW`、`DB`                    | 分别留 8、4、2、1 个字节                                         |
| 一个数最左边那一位十六进制是 `8` 到 `F`            | 按有符号数读是负数                                               |
| 全是 `F`                                           | -1                                                               |
| `80` 开头，后面全是 `0`                            | 这个位数下最小的负数                                             |
| 按一个字节看和按四个字节看，同一个地址给出不同的数 | 字节没变，是读的宽度变了                                         |
| 同一个变量，一个工具给 -2，另一个给 `0xFFFFFFFE`   | 有符号和无符号两种读法，是同一个字节模式                         |
| 每次运行，程序打印的地址都不一样                   | 系统每次把程序放到不同的地方。GDB 里固定，是因为它关了随机化     |
| 扫雷的地址始终是 `0100` 开头                       | 老程序，每次都加载到同一个地方                                   |
| 数据之间夹着几个 `00`                              | 对齐填的空位，不是你的数据                                       |
| 一长串 `F` 打头的数                                | 一个负数，位数越宽 `F` 越多。取反加一才知道是几                  |
| 字符串在内存里                                     | 一个字符一个字节，顺序是正的，不倒过来                           |
| GDB 里 `x` 命令中间那个字母                        | 管进制：`x` 是十六进制，`d` 是按有符号读的十进制                 |

## 练习

<details>
<summary>练习一：手算补码</summary>

用 8 位表示 -5，写出它的二进制和十六进制。再用取反加一，从十六进制算回 5。

提示：先写 5 的八位，每一位变成相反的，末尾加 1。

> [!NOTE]- 答案
> -5 的编码：
>
> ```text
> 取绝对值 5  = 0000 0101
> 按位取反    = 1111 1010
> 加一        = 1111 1011 = 0xFB
> ```
>
> 验证回去：
>
> ```text
> 0xFB         = 1111 1011
> 按位取反    = 0000 0100
> 加一        = 0000 0101 = 5
> ```

</details>

<details>
<summary>练习二：十六进制转二进制</summary>

`0x3C` 和 `0xA5` 各是什么二进制？

提示：一位十六进制展开成四位二进制，逐位展开就行。

> [!NOTE]- 答案
> `0x3C` 是 `0011 1100`，`0xA5` 是 `1010 0101`。

</details>

<details>
<summary>练习三：二进制转十六进制</summary>

`1100 1010` 和 `0001 1111` 各是什么十六进制？

提示：从中间切开，每四位写成一位。

> [!NOTE]- 答案
> `1100 1010` 是 `0xCA`，`0001 1111` 是 `0x1F`。

</details>

<details>
<summary>练习四：同一个值，两种读法</summary>

`0xFFFFFFFE` 按 32 位有符号数读是多少？按无符号数读是多少？

提示：看最左边那一位判断正负。负数的话，取反加一得到绝对值。

> [!NOTE]- 答案
> 有符号是 -2，无符号是 4,294,967,294。最左边那一位是 `F`，所以是负数。取反得 `0x00000001`，加一得 2。

</details>

<details>
<summary>练习五：判断正负</summary>

下面的十六进制值按有符号数读，是正数还是负数？`0x3A`、`0xA0`、`0x7FFFFFFF`、`0x80000001`。

提示：只看每个数最左边那一位。

> [!NOTE]- 答案
> `0x3A` 是正数，`0xA0` 是负数，`0x7FFFFFFF` 是正数，`0x80000001` 是负数。

</details>

<details>
<summary>练习六：把字节拼回一个数</summary>

内存里从低地址到高地址依次是四个字节 `20 30 40 50`。按一个四字节的整数读，它是多少？

提示：低地址放的是低字节。

> [!NOTE]- 答案
> `0x50403020`。最右边的两位来自地址最低的那个字节。

</details>

## 延伸阅读

- [Intel 64 和 IA-32 架构软件开发者手册](https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html)：官方下载页。卷一讲数据类型、字节序和整数范围。
- [GDB 手册，10.6 节 Examining Memory](https://sourceware.org/gdb/current/onlinedocs/gdb.html)：`x` 命令的全部格式和单位。
- [/FA、/Fa（列出文件）](https://learn.microsoft.com/zh-cn/cpp/build/reference/fa-fa-listing-file?view=msvc-170)：MSVC 输出汇编列表的选项，`c`、`s`、`u` 各是什么。
- [objdump 的文档](https://sourceware.org/binutils/docs/binutils/objdump.html)：`-s` 和 `-j` 在其中。

## 本章附件

- [bytes.c](https://github.com/kuops/kuops.github.io/tree/main/attachments/samples/re-foundations/asm/numbers-and-memory)
