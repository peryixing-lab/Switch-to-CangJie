# 接入与排错

## 先识别目标

读取实际产品的 build-profile.json5、模块清单、oh-package.json5、hvigorfile.ts、cjpm.toml 和现有类型声明。区分 HarmonyOS 与 OpenHarmony、目标 API 与最低兼容 API、设备与模拟器 ABI。核对构建脚本、IDE、命令行实际选择的编译器。检查 `cjc -v`、`cjpm -h` 与仓颉 SDK 中目标平台的库。主机编译器能用只证明可以做本机验证。

[华为的语言选择指南](https://developer.huawei.com/consumer/cn/doc/guidebook/programming-language1-0000002593254720/)有助于确定哪些流程值得测试。[仓颉 CJPM 指南](https://docs.cangjie-lang.cn/cjnative/user_manual/source_zh_cn/Compile-And-Build/cjpm_usage_OHOS.html)解释包名、依赖和构建参数。用项目锁定版本的帮助核对命令。

首次配置可对照 [Way Lau 的仓颉教程](https://github.com/waylau/cangjie-programming-language-tutorial)、[工具链检查](https://waylau.com/install-cangjie-lang/)和 [DevEco 插件配置](https://waylau.com/install-deveco-studio-cangjie-plugin/)。按两条路径排查，命令行检查编译器及其运行库，IDE 检查插件、SDK 路径和模板生成结果。教程 README 以 0.53.13 为背景，旧版截图、平台路径和下载版本仅供定位。优先使用对应产品及版本的官方文档和本机 SDK 样例。

## 选接入路径

| 现状 | 实施和验证 |
| --- | --- |
| 新 ArkTS 工程，SDK 支持仓颉模块 | 参考[增加仓颉模块](https://developer.huawei.com/consumer/cn/doc/cangjie-guides-V5/add_cangjie_module-V5/)，核对本机是否有 Enable Cangjie 或等价模板。检查生成的包、cjpm.toml、加载器与模块依赖。先测试模板导出并从 ArkTS 调一次。 |
| 普通函数或类型受生成器支持 | 先看[声明式互操作宏](https://developer.huawei.com/consumer/cn/doc/cangjie-guides-V5/interoperability_macro-V5/)。在仓颉导出层按配套模板使用 `@Interop[ArkTS]`，查看生成的声明是否准确。调用方沿用模板中的加载器及导入名。修改源定义再生成，避免手改生成文件。 |
| 需要定制转换、对象或回调 | 参考[互操作库](https://developer.huawei.com/consumer/cn/doc/cangjie-guides-V5/interoperability_lib-V5/)及[OpenHarmony 互操作实现](https://gitcode.com/openharmony/arkcompiler_cangjie_ark_interop)。检查 JSModule.registerModule 注册点、JSContext、JSCallInfo 参数个数和类型、JSValue 返回值及异常。按所用 SDK 约束隔离宏生成与手工注册，避免重复导出。 |
| 已有 Native 模块或可复用 C ABI | 保持 ArkTS 类型声明、模块路径和导出名稳定。参考[仓颉与 C 互操作](https://docs.cangjie-lang.cn/cjnative/user_manual/source_zh_cn/FFI/cangjie-c.html)，验证 `@C` 导出、`foreign` 导入、位宽、内存所有权与调用约定。先复用已有桥接，只有测量或兼容性需要时增加适配层。 |

上表的华为模块示例属于 V5 文档。其他版本需核对[互操作概览](https://developer.huawei.com/consumer/cn/doc/cangjie-guides-V5/cangjie_arkts_overview-V5/)与相应 SDK。OpenHarmony 另查[仓颉与 ArkTS 互操作](https://developer.huawei.com/consumer/cn/doc/openharmony-cangjie/cangjie-arkts/)。切勿拼接不同版本的加载器、宏、类型声明和运行库。

**已有工程实例**　LexiGlow 使用可独立测试的仓颉核心、设备侧注册模块及一层 C / N-API 适配，主机复用适配代码做对照。这个选择保留了已有 .so 导入和批处理协议。新项目可先验证模板路径，避免引入多余的 C 层。不要照搬示例项目的 ARM64 限制、系统运行库假设或清空整个 libs 目录的构建动作。

## 按首次失败位置定位

- **没有仓颉模块模板**　确认打开的是目标应用模块，再核对 IDE、插件与 SDK 配套关系。未配齐时可独立编写和验证纯算法，单列设备接入缺口。
- **能编译仓颉，ArkTS 找不到声明**　对照实际生成物、依赖键、导入名和 Hvigor 任务依赖。验证全新构建能先生成声明再编译调用方。
- **能编译，启动找不到库或符号**　从实际 HAP 解包到临时目录，用配套的 llvm-readelf 检查每个 ABI 的机器类型、SONAME、NEEDED 和动态符号。沿依赖逐层核对打包库与平台提供库，检查真机加载日志。不要靠复制主机运行库或忽略未解析符号来消除报错。
- **能调用，后台偶发崩溃**　查参数缓冲区是否已释放、是否在错误线程操作 ArkTS 对象、回调是否晚于上下文销毁。先用纯值输入和同步小样例隔离，再恢复并发。

## 从首条编译诊断缩小范围

这些是排查线索。用当前 SDK 声明和同版本文档确认具体原因。

- `undeclared identifier`、`Cannot find name`　查符号所在包、可见性和 import，检查生成代码是否先于调用方编译。
- `cannot find package`、`Cannot find module`　区分仓颉包解析、ArkTS 类型声明与设备运行时加载。检查 cjpm.toml、目标架构和依赖映射。
- `undefined symbol`　先查最终产物的动态符号和依赖，再对照 C ABI 的函数名与签名。
- `type mismatch`、`No overload matches this call`、`is not assignable to type`　逐个核对参数位宽、可空性、回调、重载和生成声明。
- `arkts-no-any-unknown`　检查边界 DTO 和生成的类型声明，避免用宽泛类型掩盖未建模的字段。
