/**
 * Sample data seeder for development verification.
 *
 * Creates a realistic set of categories and tasks so the user
 * can verify the app is working correctly after bug fixes.
 */

import type { CategoryService } from '@/modules/task/category.service';
import type { TaskService } from '@/modules/task/task.service';

const SAMPLE_CATEGORIES = [
  { name: '工作', color: '#6750A4', icon: 'work' },
  { name: '学习', color: '#386A20', icon: 'study' },
  { name: '健身', color: '#B3261E', icon: 'sports' },
  { name: '阅读', color: '#1A6C8C', icon: 'book' },
  { name: '个人项目', color: '#8C5000', icon: 'code' },
  { name: '休闲', color: '#7D5260', icon: 'coffee' },
];

const TASK_POOLS: Record<string, string[]> = {
  '工作': ['完成Q2绩效评估', '整理项目文档', '回复客户邮件', '准备周会演示'],
  '学习': ['复习线性代数第三章', '完成Rust教程第5章', '阅读论文: Transformer架构', '练习LeetCode动态规划'],
  '健身': ['晨跑5公里', '力量训练: 胸背', '瑜伽拉伸30分钟', 'HIIT间歇训练'],
  '阅读': ['读完《深入理解计算机系统》', '《人类简史》读书笔记', '浏览技术博客3篇'],
  '个人项目': ['重构认证模块', '编写单元测试', '优化数据库查询', '设计新功能原型'],
  '休闲': ['看一部电影', '练习吉他30分钟', '整理照片库'],
};

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomSubset<T>(arr: T[], count: number): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, arr.length));
}

export interface SeedServices {
  categoryService: CategoryService;
  taskService: TaskService;
}

export async function seedSampleData(services: SeedServices): Promise<{
  categories: number;
  tasks: number;
}> {
  const { categoryService, taskService } = services;

  // Delete existing data to avoid duplicates
  const existingCats = await categoryService.list();
  for (const cat of existingCats) {
    await categoryService.delete(cat.id);
  }

  // Create categories
  const createdCatIds: string[] = [];
  for (const cat of SAMPLE_CATEGORIES) {
    const created = await categoryService.create({
      name: cat.name,
      color: cat.color,
      icon: cat.icon,
    });
    createdCatIds.push(created.id);
  }

  // Create tasks per category
  const focusMinutes = [25, 30, 45, 50, 60];
  const restMinutes = [5, 10, 15];
  let taskCount = 0;

  for (let i = 0; i < SAMPLE_CATEGORIES.length; i++) {
    const cat = SAMPLE_CATEGORIES[i];
    const categoryId = createdCatIds[i];
    const pool = TASK_POOLS[cat.name] ?? [];
    const selected = randomSubset(pool, 3);

    for (const name of selected) {
      await taskService.create({
        categoryId,
        name,
        defaultFocusDuration: pick(focusMinutes) * 60,
        defaultRestDuration: pick(restMinutes) * 60,
      });
      taskCount++;
    }
  }

  return { categories: createdCatIds.length, tasks: taskCount };
}
