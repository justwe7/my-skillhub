# Node.js / NestJS 规范

用于服务端业务模块、请求处理、数据访问和外部客户端。先确认运行时、模块系统、框架及现有 ORM/SDK；普通 Node 项目不套用 Nest 的装饰器与容器。

## 默认目录

新 Nest 应用按业务聚合；仅创建当前需求用到的文件。已有项目复用等效位置。

```text
src/
├── main.ts                         # 启动、全局管线与关闭流程
├── app.module.ts                   # 应用装配
├── modules/users/
│   ├── users.module.ts             # 注册、导入、导出依赖
│   ├── users.controller.ts         # 入站接口
│   ├── users.service.ts            # 业务规则与流程
│   ├── users.repository.ts         # 需要时承载业务查询与持久化
│   └── dto/                        # 输入输出契约与校验定义
├── api/
│   ├── api.module.ts               # 注册并导出外部客户端
│   └── payments.client.ts          # 出站第三方请求
├── common/                         # 跨业务的技术能力
└── config/                         # 环境配置读取与校验
```

普通 Node HTTP 服务用 `app.ts` 装配、`users.routes.ts` 注册路由，保留相同的业务归属与 I/O 边界。脚本、CLI、worker 以入口调用业务函数，不生成 HTTP 层。

## 职责与依赖

- controller/route 提取并校验输入、调用业务、适配响应；业务流程进入 service。service 接收有语义的参数或上下文，不向下透传完整 HTTP request/response。
- 业务查询、持久化映射与事务中的数据操作集中到 repository 或已有等效模块。已有仓储/SDK 已表达所需操作时直接复用；仅有一个 ORM 连接实例不代表散落的业务查询已有清晰归属。
- 外部 HTTP 的协议、鉴权与响应映射进入 `api/<provider>.client.ts` 或已有客户端模块。这里的 `api/` 不存对外提供接口的 controller；不同鉴权上下文不强求共享一个可变实例。
- Nest 通过 [Module 与 Provider](https://docs.nestjs.com/modules) 注册、导出并注入依赖；跨模块调用公开服务，不直接 `new` 有依赖的服务。
- 局部抽离保留现有事务边界、调用顺序和错误语义；不为一个简单调用增加 interface、抽象基类和多层转发。

## 代码写法

- 类内默认按依赖与配置字段 → constructor → 公开业务方法 → 私有辅助方法组织；函数模块使用共享代码组织规则。路由 handler 按资源/操作聚拢。
- 方法用业务动词，如 `findUserById`、`createOrder`；避免泛化的 `handle` / `process`。公开服务、仓储和客户端方法标明参数与返回类型。
- 输入校验使用已选的 schema、Pipe 或等效机制。Nest 中声明 DTO 类型本身不等于启用运行时校验；复用已绑定的 [ValidationPipe 或项目校验方案](https://docs.nestjs.com/techniques/validation)。DTO、注入 token 等运行时值保留普通导入。
- 请求/用户私有状态通过参数或合适上下文传递，不写入共享服务的可变字段；公共配置、连接池等可正常共享，按实际 [Provider 作用域](https://docs.nestjs.com/fundamentals/injection-scopes) 管理。
- 返回请求结果前等待本次关键读写完成。后台工作交给已有队列/调度；错误按现有异常/结果契约向上交付，不捕获后伪装成功，也不每层重复记录日志。

## 验证

按 [最小验证原则](../SKILL.md#完成检查) 选择检查。服务/DTO 类型契约变化时做类型检查；业务、入参校验或异常行为变化时确认对应路径；Module/Provider 注册、注入关系或管线变化时验证应用装配。普通注释或文案修改不触发启动验证。
