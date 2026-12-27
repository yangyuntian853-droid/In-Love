import {maxFov} from './movement.js'

// Eye just inside the chair back. Keep looking across the writing surface,
// with enough width for both front corners and height for the brass shade.
export function deskView(width,height){
 const aspect=width/height
 // On narrow screens look a little farther down to give the desk more
 // depth. In short landscape windows keep the front lip above the buttons.
 const portrait=Math.min(1,Math.max(0,(1.25-aspect)/.75))
 const compact=Math.min(4,Math.max(0,(490-height)/70))
 const eyeY=151+8*portrait,eyeZ=-166
 const angle=(37+Math.max(3*portrait,compact))*Math.PI/180
 const depth=(eyeZ+211)*Math.cos(angle)+(eyeY-77.5)*Math.sin(angle)
 const horizontal=77/depth/aspect
 const shade=Math.atan2(eyeY-139,eyeZ+251)
 const vertical=Math.tan(angle-shade)/.936
 const fov=360/Math.PI*Math.atan(Math.max(horizontal,vertical))
 return [-14,eyeY,eyeZ,0,-angle,Math.min(fov,maxFov(aspect,3))]
}
