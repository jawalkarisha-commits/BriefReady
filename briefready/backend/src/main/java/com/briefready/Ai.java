package com.briefready;

import com.briefready.Model.*;

public interface Ai {
    Analysis analyze(State state);
    String mode();
}
