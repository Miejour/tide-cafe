# 潮汐咖啡 · TIDE COFFEE

**[直接进入 3D 咖啡厅](https://miejour.github.io/tide-cafe/)** · [阅读实验报告](report.pdf) · [查看 Notebook](TideCafe.ipynb)

按住 W 走进自动门，到吧台按 E 点单。建议使用电脑浏览器体验。

![潮汐咖啡入口](results/front.jpg)

直接用 Chrome 或 Edge 打开 **index.html**。网页已经内嵌三维场景代码、Three.js 与展台参数，可以单独拷贝，断网也能运行。使用支持 WebGL 的桌面浏览器，建议横屏。VS Code 中请用浏览器打开网页。只体验场景无需安装 Python。

## 进店体验

1. 按住 W 直走穿过自动门，靠近店员按 E 打开虚拟菜单，点击一种饮品。
2. 等待约 5 秒，按 E 取杯。向左右两侧的窗边移动，出现提示后按 E 坐下，再按 E 品尝、E 起身。
3. 到入口左侧的浮空咖啡杯旁按 E，或点击右上方的 **3DGS 展台**。切换神经着色、静态均色、关键帧插值与高斯中心。拖动杯子或角度滑块，再改变光照。指标为离线联合测试平均值。
4. 右侧唱机可用 E 开关海浪声。所有点单只发生在本地，不涉及付款。

| 操作 | 按键 |
| --- | --- |
| 行走、跑步、跳跃 | WASD、按住 Shift、空格 |
| 看向四周、缩放 | 鼠标拖动或方向键、滚轮 |
| 交互、关闭面板 | E、Esc |
| 切换第一与第三人称、时段 | V、T |
| 纪念照、回到店外、帮助 | P、R、H |

## 课程实验

- report.pdf 共四页，说明设计、算法、对照实验和局限。
- src/world.js 创建建筑、人物、家具和光照，src/play.js 处理相机、移动与交互。src/app.html 为构建模板。Three.js r160 的 MIT 许可见 src/THREE-LICENSE.txt。
- latte.py 从几何图元合成杯碟参考图。train.py 实现 CPU 可微三维高斯渲染与时间条件着色。evaluate.py 在 88 个测试组合上评估三种方法。src/renderer.js 在浏览器中直接投影高斯并执行网络推理。
- results/model.npz 为已训练参数，training.json 包含两阶段训练记录，scores.csv 为 264 条逐帧结果，metrics.json 为汇总。joint.npz 保存联合测试参考图、三种预测及掩膜。图像文件为渲染示例。
- 网格场景用于漫游，神经渲染针对展台合成杯碟。三种饮品是点单交互选项，展台固定使用拉花拿铁。场景及训练数据均由程序创建，没有使用以往作业照片。

## 复现

在项目目录使用 Python 3.12 安装依赖，执行 `python -m pip install -r requirements.txt`。在 VS Code 的 Jupyter 扩展中选择该环境，运行 TideCafe.ipynb。默认读取已有参数并重新评估，设 RETRAIN=True 可重新训练。完整命令行流程如下。

```shell
python train.py
python evaluate.py
python bundle.py
```

复现会更新同名模型、结果和网页。仅修改网页源码时运行最后一条命令即可。训练采用 CPU 单线程与随机种子 41。页面允许缩放显示，定量评估统一使用 160 × 160 分辨率。

