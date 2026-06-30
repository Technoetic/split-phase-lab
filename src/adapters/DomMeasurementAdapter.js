// @MX:NOTE DOM measurements stay behind this adapter and never enter serializable app state.

export class DomMeasurementAdapter {
	getRect(element) {
		if (!element?.getBoundingClientRect) {
			return null;
		}

		const rect = element.getBoundingClientRect();
		return {
			x: rect.x,
			y: rect.y,
			width: rect.width,
			height: rect.height,
			top: rect.top,
			right: rect.right,
			bottom: rect.bottom,
			left: rect.left,
		};
	}

	findByDataId(root, dataId) {
		return root?.querySelector?.(`[data-id="${CSS.escape(dataId)}"]`) ?? null;
	}
}
