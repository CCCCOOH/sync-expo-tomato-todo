# 确认对话框模块任务列表

## Phase 1（全部）

### UI 组件

- [x] 1.1 实现 `src/components/confirmation/ConfirmDialog.tsx`（模态对话框组件，Props: title, message, confirmLabel, cancelLabel, destructive, visible, onConfirm, onCancel；destructive=true 时确认按钮使用红色）
- [x] 1.2 实现 `src/components/confirmation/ConfirmProvider.tsx`（React Context Provider，全局管理确认对话框的显示/隐藏状态）
- [x] 1.3 实现 `src/hooks/useConfirm.ts`（返回 confirm(type, context?) → Promise<boolean>，根据 type 查找预设文案，支持 context 变量替换如 {name}）

### 预设确认类型与文案

- [x] 1.4 实现 `delete-task` 确认（「确定要删除任务「{name}」吗？该任务的所有专注记录将保留但失去关联。」）
- [x] 1.5 实现 `delete-category` 确认（「确定要删除分类「{name}」吗？分类下的任务将移至「未分类」。」）
- [x] 1.6 实现 `delete-session` 确认（「确定要删除这条专注记录吗？此操作不可撤销。」）
- [x] 1.7 实现 `clear-all-data` 确认（「确定要清空所有数据吗？此操作不可撤销。建议先导出备份。」）
- [x] 1.8 实现 `import-replace` 确认（「导入将覆盖现有数据，此操作不可撤销。确定继续吗？」）
- [x] 1.9 实现 `abandon-timer` 确认（「确定要放弃当前专注计时吗？计时进度将丢失。」）

### 集成

- [x] 1.10 在 `app/_layout.tsx` 中挂载 ConfirmProvider
- [ ] 1.11 在分类/任务删除按钮中接入 useConfirm('delete-category'/'delete-task')
- [ ] 1.12 在计时器放弃按钮中接入 useConfirm('abandon-timer')
- [ ] 1.13 在专注记录删除中接入 useConfirm('delete-session')
- [ ] 1.14 在设置页清空数据中接入 useConfirm('clear-all-data')
