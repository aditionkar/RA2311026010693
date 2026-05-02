
class MinHeap {
  /**
   * @param {Function} comparator 
  constructor(comparator) {
    this.heap = [];
    this.comparator = comparator || ((a, b) => a - b);
  }

  /**
   * @returns {number}
   */
  size() {
    return this.heap.length;
  }

  /**
   * @returns {boolean}
   */
  isEmpty() {
    return this.heap.length === 0;
  }

  /**
   * @returns {*} 
   */
  peek() {
    return this.heap.length > 0 ? this.heap[0] : null;
  }

  /**
   * @param {*} value 
   */
  insert(value) {
    this.heap.push(value);
    this._bubbleUp(this.heap.length - 1);
  }

  /**
   * @returns {*} 
   */
  extractMin() {
    if (this.heap.length === 0) return null;
    if (this.heap.length === 1) return this.heap.pop();

    const min = this.heap[0];
    this.heap[0] = this.heap.pop();
    this._sinkDown(0);
    return min;
  }

  /**
   * @param {Array} array
   */
  buildFromArray(array) {
    this.heap = [...array];
    for (let i = Math.floor(this.heap.length / 2) - 1; i >= 0; i--) {
      this._sinkDown(i);
    }
  }

  /**
   * @param {number} k 
   * @returns {Array} 
   */
  extractTopK(k) {
    const result = [];
    const count = Math.min(k, this.heap.length);
    for (let i = 0; i < count; i++) {
      result.push(this.extractMin());
    }
    return result;
  }

  /**
   * @private
   * @param {number} index
   */
  _bubbleUp(index) {
    while (index > 0) {
      const parentIndex = Math.floor((index - 1) / 2);
      if (this.comparator(this.heap[index], this.heap[parentIndex]) < 0) {
        [this.heap[index], this.heap[parentIndex]] = [this.heap[parentIndex], this.heap[index]];
        index = parentIndex;
      } else {
        break;
      }
    }
  }

  /**
   * @private
   * @param {number} index
   */
  _sinkDown(index) {
    const length = this.heap.length;
    while (true) {
      let smallest = index;
      const left = 2 * index + 1;
      const right = 2 * index + 2;

      if (left < length && this.comparator(this.heap[left], this.heap[smallest]) < 0) {
        smallest = left;
      }
      if (right < length && this.comparator(this.heap[right], this.heap[smallest]) < 0) {
        smallest = right;
      }

      if (smallest !== index) {
        [this.heap[index], this.heap[smallest]] = [this.heap[smallest], this.heap[index]];
        index = smallest;
      } else {
        break;
      }
    }
  }
}

/**
 *
 * @returns {Function} 
 */
function createNotificationComparator() {
  const PRIORITY_MAP = {
    Placement: 1,
    Result: 2,
    Event: 3,
  };

  return (a, b) => {
    const priorityA = PRIORITY_MAP[a.Type] || 999;
    const priorityB = PRIORITY_MAP[b.Type] || 999;


    if (priorityA !== priorityB) {
      return priorityA - priorityB;
    }

  
    const timeA = new Date(a.Timestamp).getTime();
    const timeB = new Date(b.Timestamp).getTime();
    return timeB - timeA; 
  };
}

module.exports = { MinHeap, createNotificationComparator };
