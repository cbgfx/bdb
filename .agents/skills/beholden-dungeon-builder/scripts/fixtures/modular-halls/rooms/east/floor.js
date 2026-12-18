const [x,y,w,h]=data;
region(L,x,y,w,h,()=>flagstones(L,box(x,y,w,h),{x,y,w,h}));
