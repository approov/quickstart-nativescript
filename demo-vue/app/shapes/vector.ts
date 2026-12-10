// Vector drawings with each platform's own tools: CAShapeLayer on iOS and
// ShapeDrawable with a Path on Android. The shapes, state graphics and icons
// are drawn from the Shapes SVGs this way, never as raster images.
// The same file is in each demo app.

import { Color, isAndroid, Placeholder, Utils } from '@nativescript/core';
import type { CreateViewEventData } from '@nativescript/core';

// One path on the grid: move, line, quadratic curve and close commands, a
// rounded rectangle, a circle or an arc (angles in degrees, clockwise from
// three o'clock)
export type Command = ['M', number, number] | ['L', number, number] | ['Q', number, number, number, number] | ['Z'];
export interface Mark {
  path?: Command[];
  rect?: [number, number, number, number, number];
  circle?: [number, number, number];
  arc?: [number, number, number, number, number];
  fill?: string;
  stroke?: string;
  width?: number;
  dash?: [number, number];
}

// A square view that draws marks on a grid x grid canvas, scaled to its size
export class VectorView {
  readonly view = new Placeholder();
  private nativeView: any = null;
  private marks: Mark[] = [];
  private size = 0;
  private grid: number;

  constructor(grid: number) {
    this.grid = grid;
    this.view.on('creatingView', (args: CreateViewEventData) => {
      this.nativeView = isAndroid ? new android.view.View(args.context) : UIView.new();
      args.view = this.nativeView;
      this.render();
    });
  }

  // Draws marks at size x size device independent pixels
  draw(marks: Mark[], size: number) {
    this.marks = marks;
    this.size = size;
    this.view.width = size;
    this.view.height = size;
    this.render();
  }

  private render() {
    if (!this.nativeView) {
      return;
    }
    if (isAndroid) {
      this.renderAndroid();
    } else {
      this.renderIOS();
    }
  }

  private renderAndroid() {
    const Paint = android.graphics.Paint;
    const drawables = Array.create(android.graphics.drawable.Drawable, this.marks.length);
    this.marks.forEach((mark, index) => {
      const path = new android.graphics.Path();
      if (mark.rect) {
        const [x, y, w, h, r] = mark.rect;
        path.addRoundRect(new android.graphics.RectF(x, y, x + w, y + h), r, r, android.graphics.Path.Direction.CW);
      } else if (mark.circle) {
        const [cx, cy, r] = mark.circle;
        path.addCircle(cx, cy, r, android.graphics.Path.Direction.CW);
      } else if (mark.arc) {
        const [cx, cy, r, start, sweep] = mark.arc;
        path.addArc(new android.graphics.RectF(cx - r, cy - r, cx + r, cy + r), start, sweep);
      } else {
        for (const command of mark.path || []) {
          if (command[0] === 'M') {
            path.moveTo(command[1], command[2]);
          } else if (command[0] === 'L') {
            path.lineTo(command[1], command[2]);
          } else if (command[0] === 'Q') {
            path.quadTo(command[1], command[2], command[3], command[4]);
          } else {
            path.close();
          }
        }
      }
      const drawable = new android.graphics.drawable.ShapeDrawable(
        new android.graphics.drawable.shapes.PathShape(path, this.grid, this.grid),
      );
      const paint = drawable.getPaint();
      paint.setAntiAlias(true);
      paint.setColor(new Color(mark.fill || mark.stroke || '#000000').android);
      paint.setStyle(mark.fill && mark.stroke ? Paint.Style.FILL_AND_STROKE : mark.fill ? Paint.Style.FILL : Paint.Style.STROKE);
      paint.setStrokeWidth(mark.width || 0);
      paint.setStrokeCap(Paint.Cap.ROUND);
      paint.setStrokeJoin(Paint.Join.ROUND);
      if (mark.dash) {
        const intervals = Array.create('float', 2);
        intervals[0] = mark.dash[0];
        intervals[1] = mark.dash[1];
        paint.setPathEffect(new android.graphics.DashPathEffect(intervals, 0));
      }
      drawables[index] = drawable;
    });
    this.nativeView.setBackground(new android.graphics.drawable.LayerDrawable(drawables));
  }

  private renderIOS() {
    const view = this.nativeView as UIView;
    const old = view.layer.sublayers;
    if (old) {
      for (let i = old.count - 1; i >= 0; i--) {
        (old.objectAtIndex(i) as CALayer).removeFromSuperlayer();
      }
    }
    const container = CALayer.layer();
    container.frame = CGRectMake(0, 0, this.grid, this.grid);
    container.anchorPoint = CGPointMake(0, 0);
    container.position = CGPointMake(0, 0);
    const scale = this.size / this.grid;
    container.transform = CATransform3DMakeScale(scale, scale, 1);
    for (const mark of this.marks) {
      let path: UIBezierPath;
      if (mark.rect) {
        const [x, y, w, h, r] = mark.rect;
        path = UIBezierPath.bezierPathWithRoundedRectCornerRadius(CGRectMake(x, y, w, h), r);
      } else if (mark.circle) {
        const [cx, cy, r] = mark.circle;
        path = UIBezierPath.bezierPathWithOvalInRect(CGRectMake(cx - r, cy - r, 2 * r, 2 * r));
      } else if (mark.arc) {
        const [cx, cy, r, start, sweep] = mark.arc;
        const radians = Math.PI / 180;
        path = UIBezierPath.bezierPathWithArcCenterRadiusStartAngleEndAngleClockwise(
          CGPointMake(cx, cy),
          r,
          start * radians,
          (start + sweep) * radians,
          true,
        );
      } else {
        path = UIBezierPath.bezierPath();
        for (const command of mark.path || []) {
          if (command[0] === 'M') {
            path.moveToPoint(CGPointMake(command[1], command[2]));
          } else if (command[0] === 'L') {
            path.addLineToPoint(CGPointMake(command[1], command[2]));
          } else if (command[0] === 'Q') {
            path.addQuadCurveToPointControlPoint(CGPointMake(command[3], command[4]), CGPointMake(command[1], command[2]));
          } else {
            path.closePath();
          }
        }
      }
      const shape = CAShapeLayer.layer();
      shape.path = path.CGPath;
      shape.fillColor = mark.fill ? new Color(mark.fill).ios.CGColor : null;
      shape.strokeColor = mark.stroke ? new Color(mark.stroke).ios.CGColor : null;
      shape.lineWidth = mark.width || 0;
      shape.lineCap = kCALineCapRound;
      shape.lineJoin = kCALineJoinRound;
      if (mark.dash) {
        shape.lineDashPattern = NSArray.arrayWithArray([mark.dash[0], mark.dash[1]] as any);
      }
      container.addSublayer(shape);
    }
    view.layer.addSublayer(container);
  }
}

// Device independent pixels for a size in device pixels
export const toDips = (pixels: number) => Utils.layout.toDeviceIndependentPixels(pixels);
