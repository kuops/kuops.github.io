---
title: "确认环境"
description: "装好以后怎么确认装对了：版本对得上，位数选得对。"
order: 2
---

这一章用几条命令确认两件事：版本和书里对得上，位数选得对。

位数是重点。编译器和调试器都分 32 位和 64 位，用错了不报错，只是编出来的程序位数不对，或者调试器开着一个空窗口。到那时候再回头找，每一章的输出都和书里对不上，很难查出原因。

## 工具也分位数

程序分 32 位和 64 位。工具也分。

Visual Studio 带了几套编译环境。用哪一套，决定用哪个编译器，编出来的程序是多少位。同一个 `hello.c`，在不同的环境里编，结果不一样。

x64dbg 带了两个调试器。`x32dbg` 只能调 32 位的程序，`x64dbg` 只能调 64 位的。给它一个位数不对的程序，它照样开窗口，只是什么都不加载。

所以装好以后要各验一次。

## 最小实验：编一个程序，看它是多少位

先写一个最小的程序，两个平台各编一次。把它存成 `hello.c`：

```c file=hello.c
#include <stdio.h>

int main(void) {
    printf("Hello, reverse engineering!\n");
    return 0;
}
```

<!--tab:Windows x64-->

打开 PowerShell，先运行这两条命令，把编译环境设成 64 位。第二条最后的参数不能省，省了进去的是 32 位的环境：

```powershell
Import-Module "C:\Program Files\Microsoft Visual Studio\18\Community\Common7\Tools\Microsoft.VisualStudio.DevShell.dll"
Enter-VsDevShell -VsInstallPath "C:\Program Files\Microsoft Visual Studio\18\Community" -SkipAutomaticLocation -DevCmdArguments "-arch=x64 -host_arch=x64"
```

```text
**********************************************************************
** Visual Studio 2026 Developer PowerShell v18.12.1
** Copyright (c) 2026 Microsoft Corporation
**********************************************************************
```

这个设置只对当前这个窗口有效，关掉就没了。

进到 `hello.c` 所在的目录，编译并运行：

```powershell
cl hello.c
```

```text
Microsoft (R) C/C++ Optimizing Compiler Version 19.52.37029 for x64
版权所有(C) Microsoft Corporation。保留所有权利。

hello.c
Microsoft (R) Incremental Linker Version 14.52.37029.0
Copyright (C) Microsoft Corporation.  All rights reserved.

/out:hello.exe
hello.obj
```

头两行是编译器的版本，`for x64` 说的是它编出来的是 64 位程序。编译和链接是两步，第二步用的是下面那个 `Incremental Linker`，`cl` 替你一起做了。

```powershell
.\hello.exe
```

```text
Hello, reverse engineering!
```

程序编出来了。它是多少位，写在它自己的文件头里。`dumpbin` 是 Visual Studio 自带的工具，能把文件头打印出来。`findstr` 只留下带 `machine` 的那一行：

```powershell
dumpbin /headers hello.exe | findstr /i machine
```

```text
            8664 machine (x64)
```

<!--tab:Linux x64-->

```console
gcc hello.c -o hello
```

`gcc` 成功的时候什么都不打印。

```console
./hello
```

```text
Hello, reverse engineering!
```

```console
readelf -h hello | grep -E 'Class|Machine|Type'
```

```text
  Class:                             ELF64
  Type:                              DYN (Position-Independent Executable file)
  Machine:                           Advanced Micro Devices X86-64
```

<!--tabs-end-->

两边的输出长得不一样，说的是同一件事：这是一个 64 位的程序。Windows 这边是 `8664 machine (x64)`，Linux 这边是 `ELF64` 和 `Advanced Micro Devices X86-64`。

这一步以后会反复用。==拿到一个陌生的程序，先用同样的办法看它是多少位，再决定开哪个调试器==。

<details>
<summary>32 位的版本：换个参数再编一次</summary>

另开一个 PowerShell 窗口，两条命令照旧，只把最后的参数换成 `"-arch=x86 -host_arch=x64"`，进去的是 32 位的环境。在里面，同一个 `hello.c` 这样编：

```powershell
cl hello.c
```

```text
Microsoft (R) C/C++ Optimizing Compiler Version 19.52.37029 for x86
版权所有(C) Microsoft Corporation。保留所有权利。

hello.c
Microsoft (R) Incremental Linker Version 14.52.37029.0
Copyright (C) Microsoft Corporation.  All rights reserved.

/out:hello.exe
hello.obj
```

```powershell
dumpbin /headers hello.exe | findstr /i machine
```

```text
             14C machine (x86)
                   32 bit word machine
```

源码一个字没改，换了一个环境，编出来的就是 32 位的程序。Linux 这一列不做 32 位，原因在后面。

</details>

## 版本对不对

Windows 这一侧的版本刚才已经看到了：编译器 `19.52.37029`，链接器 `14.52.37029.0`。书里 Windows 这一列的输出来自这两个版本。

Linux 这一侧不强求版本。那几个包都是用 apt 装的，装好以后会跟着系统升级，和书里的略有出入不要紧。确认每个都装上了就行，报得出版本号的就是装上了：

```console
gcc --version
g++ --version
gdb --version
objdump --version
readelf --version
strace --version
ltrace --version
xxd --version
scanmem --version
```

## 进哪种环境，编出多少位

`cl.exe` 不止一个。它在 `VC\Tools\MSVC\14.52.37025\bin` 下面分四处，每处一个：

| `cl.exe` 的位置 | 编出来的程序 |
| --------------- | ------------ |
| `Hostx64\x64`   | 64 位        |
| `Hostx86\x64`   | 64 位        |
| `Hostx64\x86`   | 32 位        |
| `Hostx86\x86`   | 32 位        |

`Host` 后面那段说的是编译器自己以多少位运行，最后那段说的是它编出来的程序是多少位。

直接去运行其中某一个，或者只把它的目录加进 `PATH`，都不行。它找不到头文件，编 `hello.c` 第一步就停：

```text
hello.c(1): fatal error C1034: stdio.h: 不包括路径集
```

头文件和库在哪儿，要靠环境告诉它。进环境就是前面那两条命令，位数由最后的参数决定：

| 给 `Enter-VsDevShell` 的参数 | `cl.exe` 的位置 |
| ---------------------------- | --------------- |
| `-arch=x64 -host_arch=x64`   | `Hostx64\x64`   |
| `-arch=x86 -host_arch=x64`   | `Hostx64\x86`   |
| 不带位数参数                 | `Hostx86\x86`   |

进了环境以后，`Get-Command cl` 报出 `cl.exe` 的完整路径，末尾就是上表里的位置。拿不准自己在哪种环境里，看这一处。


![PowerShell 里进了 Visual Studio 2026 的开发环境，编译并运行 hello.c](setup-images/01-powershell-cl-hello.png)

## x96dbg 是启动器

x64dbg 没有安装程序，解压到一个目录就能用。解压出来的 `release` 目录里有三样东西：一个 `x96dbg.exe`，还有 `x32` 和 `x64` 两个目录。本书把它放在 `C:\Program Files\x64dbg`。

调试器有两个：`x32\x32dbg.exe` 和 `x64\x64dbg.exe`。`x96dbg.exe` 是启动器（launcher），自己不调程序。直接双击它，只是弹出一个小窗口让你挑调试器，上面三个按钮：`x32dbg`、`x64dbg`、`安装`，不会打开任何程序。它的用处是带参数启动：把一个程序的路径交给它，它按这个程序的位数，替你开对应的那个调试器。

拿 `hello.exe` 的两个版本各试一遍，结果是这样：

| 哪个程序         | 给它 64 位的 `hello.exe`                                | 给它 32 位的 `hello.exe`                                |
| ---------------- | ------------------------------------------------------- | ------------------------------------------------------- |
| `x96dbg.exe`     | 启动 `x64dbg`，由它加载                                 | 启动 `x32dbg`，由它加载                                 |
| `x64\x64dbg.exe` | 已加载                                                  | 窗口开了，没加载。状态栏：`请您用x32dbg来调试这个程序!` |
| `x32\x32dbg.exe` | 窗口开了，没加载。状态栏：`请您用x64dbg来调试这个程序!` | 已加载                                                  |

开对了，标题栏里有被调试程序的名字，格式是 `程序名 - PID: 进程号 - 模块: 模块名 - 线程: 主线程 线程号 - 调试器名`。进程号和线程号每次运行都不一样。模块名是调试器停下来时所在的那个模块，比如 `ntdll.dll`。开错了，标题栏里只有调试器的名字，提示在窗口最下面一行状态栏里。它不弹框，窗口看着和平时差不多，很容易看漏。

带参数启动，路径里有空格，要加引号，前面再加一个 `&`：

```powershell
& "C:\Program Files\x64dbg\x96dbg.exe" .\hello.exe
```

拿不准一个程序是多少位，就用启动器，它自己挑。路径写错了，它会弹一个框：`文件没找到，或者已被占用!`。

![x64dbg（2026-05-27 的快照）打开了 64 位的 hello.exe，右上角是寄存器](setup-images/02-x64dbg-hello.png)

## Linux 这一列只有 64 位

GCC 加上 `-m32` 可以编 32 位的程序。在 Ubuntu 24.04 上试一下：

```console
gcc -m32 hello.c -o hello32
```

```text
In file included from hello.c:1:
/usr/include/stdio.h:28:10: fatal error: bits/libc-header-start.h: No such file or directory
   28 | #include <bits/libc-header-start.h>
      |          ^~~~~~~~~~~~~~~~~~~~~~~~~~
compilation terminated.
```

系统里没有 32 位的头文件和库，第一步就停了。这本书在 Linux 上只做 64 位，用不到 `-m32`。32 位的东西放到 Windows 这一列去学，扫雷和魔兽争霸 3 这些老游戏都是 32 位的 Windows 程序。

## 在真实目标上：扫雷是多少位

第 1 章用的 `winmine.exe`，先看它的文件头。在进了编译环境的那个 PowerShell 窗口里，`dumpbin` 就能用：

```powershell
dumpbin /headers winmine.exe | findstr /i machine
```

```text
             14C machine (x86)
                   32 bit word machine
```

32 位。所以要用 `x32dbg` 开它。在 `winmine.exe` 所在的目录里：

```powershell
& "C:\Program Files\x64dbg\x96dbg.exe" .\winmine.exe
```

起来的是 `x32dbg`，标题栏以 `winmine.exe - PID:` 开头。

看窗口右上角的寄存器一栏，名字是 `EAX`、`EBX`、`ECX`、`EDX`、`ESI`、`EDI`、`EBP`、`ESP`、`EIP`。这是 32 位进程在调试器里的样子。前面用 `x64dbg` 开 `hello.exe` 的时候，这一栏是 `RAX` 到 `R15`，再加一个 `RIP`。这些名字是什么意思，第 5 章讲。

![x32dbg（2026-05-27 的快照）打开了 Windows XP 初版的 winmine.exe，框出的是调试器的名字和右上角的寄存器一栏](setup-images/03-x32dbg-winmine.png)

## 识别清单

| 看到什么                                                                             | 想到什么                                                                   |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| `无法将“cl”项识别为 cmdlet、函数、脚本文件或可运行程序的名称`                        | 还没进编译环境。照“最小实验”里那样先进去                                   |
| `fatal error C1034: stdio.h: 不包括路径集`                                           | 直接运行了 `cl.exe`，没有先进环境。它找不到头文件                          |
| `cl` 的版本行末尾是 `for x86`，你想编的是 64 位                                      | 进的是 32 位的环境。另开一个窗口，参数用 `-arch=x64 -host_arch=x64`        |
| `dumpbin` 报 `14C machine (x86)`，你想编的是 64 位                                   | 同上。要是你看的不是自己编的程序，那就是它本来就是 32 位的                 |
| x64dbg 的窗口开了，标题栏里没有程序的名字，状态栏写着 `请您用x32dbg来调试这个程序!`  | 程序是 32 位的。换 `x32dbg.exe`，或者用 `x96dbg.exe` 让它自己挑            |
| 同样的空窗口，状态栏写着 `请您用x64dbg来调试这个程序!`                               | 程序是 64 位的。换 `x64dbg.exe`                                            |
| `x96dbg.exe` 弹出 `文件没找到，或者已被占用!`                                        | 传给它的路径不对                                                           |
| `gcc -m32` 报 `fatal error: bits/libc-header-start.h: No such file or directory`     | 系统里没有 32 位的头文件和库。这本书的 Linux 这一列不做 32 位，去掉 `-m32` |
| `readelf -h` 里 `Machine` 一行不是 `Advanced Micro Devices X86-64`                   | 你编出来的不是 x86-64 的程序，后面每一章的输出都对不上                     |
| 提示 `command not found`                                                             | 那个工具没装上。按本章末尾的包名装                                         |

## 练习

<details>
<summary>练习 1：Cheat Engine 的三个程序各是多少位</summary>

第 1 章装的 Cheat Engine，安装目录里有 `cheatengine-x86_64.exe`、`cheatengine-i386.exe`，还有启动它们的 `Cheat Engine.exe`。用 `dumpbin` 看这三个各是多少位。

提示：在进了 64 位环境的 PowerShell 窗口里用。`dumpbin /headers` 后面跟完整的路径，路径里有空格，要加引号。

> [!NOTE]- 答案
> `cheatengine-x86_64.exe` 是 `8664 machine (x64)`。`cheatengine-i386.exe` 是 `14C machine (x86)`。`Cheat Engine.exe` 也是 `14C machine (x86)`，启动器自己是 32 位的，这不影响它去启动 64 位的主程序。

</details>

<details>
<summary>练习 2：编一个 32 位的 hello.exe，让启动器去开它</summary>

另开一个 PowerShell 窗口，参数换成 `"-arch=x86 -host_arch=x64"`，重新编一遍 `hello.c`，再用 `x96dbg.exe` 打开编出来的 `hello.exe`。

> [!NOTE]- 答案
> `dumpbin` 报 `14C machine (x86)`。`x96dbg.exe` 起来的是 `x32dbg`，标题栏里有 `hello.exe` 和 `x32dbg`。

</details>

## 延伸阅读

- [Visual Studio 下载页](https://visualstudio.microsoft.com/zh-hans/downloads/)：各个版本的下载入口。
- [从命令行使用 Microsoft C++ 生成工具](https://learn.microsoft.com/zh-cn/cpp/build/building-on-the-command-line)：微软的说明，`cl.exe` 在哪些位置、每种环境是怎么回事，写在里面。
- [x64dbg 官网](https://x64dbg.com/)：下载和文档。

## 本章附件

这一章的源码和输出都短，正文里是完整的，没有另外的附件。用到的软件书里不附带，按下表自己拿。

| 用到什么                     | 从哪儿拿                                                                                                                                                                           |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Visual Studio Community 2026 | [微软的下载页](https://visualstudio.microsoft.com/zh-hans/downloads/)。书里只用 `cl`、`link`、`dumpbin`，装“使用 C++ 的桌面开发”这一个工作负荷（workload）就够                     |
| x64dbg                       | [官网](https://x64dbg.com/)。用 2026-05-27 的快照：[snapshot_2026-05-27_12-11.zip](https://sourceforge.net/projects/x64dbg/files/snapshots/snapshot_2026-05-27_12-11.zip/download) |
| Cheat Engine 7.7 汉化版      | 第 1 章给过地址                                                                                                                                                                    |
| hexed.it                     | [hexed.it](https://hexed.it/)，在浏览器里用，不用安装                                                                                                                              |
| Ubuntu 24.04                 | 自己准备。要用到的包：`build-essential`、`gdb`、`strace`、`ltrace`、`xxd`、`scanmem`                                                                                               |
